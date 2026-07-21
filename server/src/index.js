import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma, parseOrder, parseProduct, serializeProduct } from "./prisma.js";
import { requireAdmin, signAdmin } from "./auth.js";
import { sendOrderEmails } from "./email.js";
import { orderSchema, productSchema, statusSchema } from "./validators.js";

const app = express();
const port = process.env.PORT || 4000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "12mb" }));

app.get("/api/health", (req, res) => {
  res.json({ ok: true, brand: "Fashion Abdel" });
});

app.get("/api/products", async (req, res, next) => {
  try {
    const { search = "", category = "" } = req.query;
    const products = await prisma.product.findMany({
      where: {
        AND: [
          search
            ? {
                OR: [
                  { name: { contains: String(search) } },
                  { description: { contains: String(search) } },
                ],
              }
            : {},
          category ? { category: String(category) } : {},
        ],
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(products.map(parseProduct));
  } catch (error) {
    next(error);
  }
});

app.get("/api/products/:id", async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!product) return res.status(404).json({ message: "Produit introuvable." });
    return res.json(parseProduct(product));
  } catch (error) {
    next(error);
  }
});

app.post("/api/orders", async (req, res, next) => {
  try {
    const payload = orderSchema.parse(req.body);
    const productIds = payload.items.map((item) => item.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });
    const productMap = new Map(products.map((product) => [product.id, parseProduct(product)]));

    const items = payload.items.map((item) => {
      const product = productMap.get(item.productId);
      if (!product) throw new Error(`Produit ${item.productId} introuvable.`);
      if (!product.sizes.includes(item.size)) throw new Error(`Taille indisponible pour ${product.name}.`);
      if (!product.colors.includes(item.color)) throw new Error(`Couleur indisponible pour ${product.name}.`);
      if (item.qty > product.stock) throw new Error(`${product.name} est en rupture ou stock insuffisant.`);

      return {
        productId: product.id,
        name: product.name,
        size: item.size,
        color: item.color,
        qty: item.qty,
        price: product.price,
      };
    });

    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const count = await prisma.order.count();
    const orderNumber = `CMD-${new Date().getFullYear()}-${String(count + 1).padStart(6, "0")}`;

    const order = await prisma.order.create({
      data: {
        orderNumber,
        customerName: payload.customerName,
        customerEmail: payload.customerEmail,
        customerPhone: payload.customerPhone,
        address: payload.address,
        items: JSON.stringify(items),
        total,
      },
    });

    await Promise.all(
      items.map((item) =>
        prisma.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.qty } },
        }),
      ),
    );

    const parsedOrder = parseOrder(order);
    await sendOrderEmails(parsedOrder);
    res.status(201).json(parsedOrder);
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const admin = await prisma.admin.findUnique({ where: { email } });
    const valid = admin ? await bcrypt.compare(password, admin.passwordHash) : false;

    if (!valid) return res.status(401).json({ message: "Identifiants incorrects." });
    return res.json({ token: signAdmin(admin), admin: { id: admin.id, email: admin.email } });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/products", requireAdmin, async (req, res, next) => {
  try {
    const products = await prisma.product.findMany({ orderBy: { createdAt: "desc" } });
    res.json(products.map(parseProduct));
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/products", requireAdmin, async (req, res, next) => {
  try {
    const payload = productSchema.parse(req.body);
    const product = await prisma.product.create({ data: serializeProduct(payload) });
    res.status(201).json(parseProduct(product));
  } catch (error) {
    next(error);
  }
});

app.put("/api/admin/products/:id", requireAdmin, async (req, res, next) => {
  try {
    const payload = productSchema.parse(req.body);
    const product = await prisma.product.update({
      where: { id: Number(req.params.id) },
      data: serializeProduct(payload),
    });
    res.json(parseProduct(product));
  } catch (error) {
    next(error);
  }
});

app.delete("/api/admin/products/:id", requireAdmin, async (req, res, next) => {
  try {
    await prisma.product.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/orders", requireAdmin, async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({ orderBy: { createdAt: "desc" } });
    res.json(orders.map(parseOrder));
  } catch (error) {
    next(error);
  }
});

app.patch("/api/admin/orders/:id/status", requireAdmin, async (req, res, next) => {
  try {
    const payload = statusSchema.parse(req.body);
    const order = await prisma.order.update({
      where: { id: Number(req.params.id) },
      data: { status: payload.status },
    });
    res.json(parseOrder(order));
  } catch (error) {
    next(error);
  }
});

if (process.env.NODE_ENV === "production") {
  const clientDist = path.resolve(__dirname, "../../client/dist");
  app.use(express.static(clientDist));
  app.get(/.*/, (req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use((error, req, res, next) => {
  console.error(error);
  const message = error?.issues?.[0]?.message || error.message || "Erreur serveur.";
  res.status(error.name === "ZodError" ? 400 : 500).json({ message });
});

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`API Fashion Abdel sur http://localhost:${port}`);
  });
}

export default app;

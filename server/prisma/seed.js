import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const products = [
  {
    name: "Oversize Hoodie Sand",
    description: "Hoodie epais coupe oversize, interieur doux, logo minimal brode poitrine.",
    price: 449,
    compareAtPrice: 500,
    brand: "Bershka",
    category: "Hoodies",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Sand", "Black", "Cream"],
    images: [
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1578681994506-b8f463449011?auto=format&fit=crop&w=900&q=80",
    ],
    isNew: true,
    isTrending: true,
    stock: 24,
  },
  {
    name: "Cargo Pants Noir",
    description: "Pantalon cargo streetwear, poches utilitaires, taille ajustable et fit relaxed.",
    price: 399,
    compareAtPrice: 459,
    brand: "Pull&Bear",
    category: "Pantalons",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Black", "Olive"],
    images: [
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80",
    ],
    isNew: false,
    isTrending: true,
    stock: 18,
  },
  {
    name: "T-shirt Heavy Cotton",
    description: "T-shirt coton lourd 240 gsm, coupe droite, col solide et tombant premium.",
    price: 199,
    compareAtPrice: 249,
    brand: "Zara",
    category: "T-shirts",
    sizes: ["XS", "S", "M", "L", "XL"],
    colors: ["White", "Black", "Beige"],
    images: [
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=900&q=80",
    ],
    isNew: true,
    isTrending: false,
    stock: 40,
  },
  {
    name: "Veste Coach Signature",
    description: "Veste legere mi-saison avec boutons pression, doublure douce et marquage discret.",
    price: 529,
    compareAtPrice: 599,
    brand: "Fashion Abdel",
    category: "Vestes",
    sizes: ["M", "L", "XL"],
    colors: ["Black", "Stone"],
    images: [
      "https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80",
    ],
    isNew: true,
    isTrending: true,
    stock: 12,
  },
];

async function main() {
  const email = process.env.ADMIN_EMAIL || "admin@example.com";
  const password = process.env.ADMIN_PASSWORD || "admin123";
  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.admin.upsert({
    where: { email },
    update: { passwordHash },
    create: { email, passwordHash },
  });

  const extraAdmins = [
    { email: "adbelah@gmail.com", password: "adbdellah123" },
    { email: "abdellahmargis@gmail.com", password: "adbdellah123" }
  ];

  for (const admin of extraAdmins) {
    const hash = await bcrypt.hash(admin.password, 12);
    await prisma.admin.upsert({
      where: { email: admin.email },
      update: { passwordHash: hash },
      create: { email: admin.email, passwordHash: hash },
    });
  }

  for (const product of products) {
    const existing = await prisma.product.findFirst({ where: { name: product.name } });
    const data = {
        ...product,
        sizes: JSON.stringify(product.sizes),
        colors: JSON.stringify(product.colors),
        images: JSON.stringify(product.images),
      };

    if (existing) {
      await prisma.product.update({ where: { id: existing.id }, data });
    } else {
      await prisma.product.create({ data });
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

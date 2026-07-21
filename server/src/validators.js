import { z } from "zod";

export const productSchema = z.object({
  name: z.string().min(2),
  description: z.string().min(10),
  price: z.coerce.number().positive(),
  compareAtPrice: z.coerce.number().positive().optional().nullable(),
  brand: z.string().min(1).default("Fashion Abdel"),
  category: z.string().min(2),
  sizes: z.array(z.string().min(1)).min(1),
  colors: z.array(z.string().min(1)).min(1),
  images: z.array(z.string().min(1)).min(1),
  isNew: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  stock: z.coerce.number().int().min(0),
});

export const orderSchema = z.object({
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(6),
  address: z.string().min(8),
  items: z
    .array(
      z.object({
        productId: z.number().int(),
        size: z.string().min(1),
        color: z.string().min(1),
        qty: z.number().int().positive(),
      }),
    )
    .min(1),
});

export const statusSchema = z.object({
  status: z.enum(["pending", "confirmed", "shipped", "delivered"]),
});

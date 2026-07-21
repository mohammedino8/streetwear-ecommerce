import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();

export function parseProduct(product) {
  if (!product) return null;

  return {
    ...product,
    sizes: JSON.parse(product.sizes || "[]"),
    colors: JSON.parse(product.colors || "[]"),
    images: JSON.parse(product.images || "[]"),
  };
}

export function parseOrder(order) {
  if (!order) return null;

  return {
    ...order,
    items: JSON.parse(order.items || "[]"),
  };
}

export function serializeProduct(input) {
  return {
    name: input.name,
    description: input.description,
    price: Number(input.price),
    compareAtPrice: input.compareAtPrice ? Number(input.compareAtPrice) : null,
    brand: input.brand || "",
    category: input.category,
    sizes: JSON.stringify(input.sizes || []),
    colors: JSON.stringify(input.colors || []),
    images: JSON.stringify(input.images || []),
    isNew: Boolean(input.isNew),
    isTrending: Boolean(input.isTrending),
    stock: Number(input.stock || 0),
  };
}

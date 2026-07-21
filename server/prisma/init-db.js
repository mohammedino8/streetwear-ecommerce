import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Product" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "name" TEXT NOT NULL,
      "description" TEXT NOT NULL,
      "price" REAL NOT NULL,
      "compareAtPrice" REAL,
      "brand" TEXT NOT NULL DEFAULT '',
      "category" TEXT NOT NULL,
      "sizes" TEXT NOT NULL,
      "colors" TEXT NOT NULL,
      "images" TEXT NOT NULL,
      "isNew" BOOLEAN NOT NULL DEFAULT false,
      "isTrending" BOOLEAN NOT NULL DEFAULT false,
      "stock" INTEGER NOT NULL DEFAULT 0,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await prisma.$executeRawUnsafe(`ALTER TABLE "Product" ADD COLUMN "compareAtPrice" REAL;`).catch(() => {});
  await prisma.$executeRawUnsafe(`ALTER TABLE "Product" ADD COLUMN "brand" TEXT NOT NULL DEFAULT '';`).catch(() => {});

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Order" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "orderNumber" TEXT NOT NULL,
      "customerName" TEXT NOT NULL,
      "customerEmail" TEXT NOT NULL,
      "customerPhone" TEXT NOT NULL,
      "address" TEXT NOT NULL,
      "items" TEXT NOT NULL,
      "total" REAL NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'pending',
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "Order_orderNumber_key" ON "Order"("orderNumber");
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Admin" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "email" TEXT NOT NULL,
      "passwordHash" TEXT NOT NULL
    );
  `);

  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "Admin_email_key" ON "Admin"("email");
  `);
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

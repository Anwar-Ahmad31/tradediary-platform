import { PrismaClient } from "@prisma/client";

// Prevents multiple PrismaClient instances during Next.js dev hot-reload
// (each hot-reload would otherwise open a new DB connection pool).
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

import { PrismaClient } from "@prisma/client";
// Validate environment configuration as early as possible (throws on misconfig).
import "@/lib/env";

// Reuse a single PrismaClient across hot-reloads in dev, otherwise Next.js
// would spawn a new connection pool on every change and exhaust MySQL.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

import { PrismaClient } from "@prisma/client";

/**
 * Prisma client instance
 */
export const prisma = new PrismaClient({
  // The database is far from the server, so the default 5 seconds can be short
  // for a sale that saves several things at once
  transactionOptions: { maxWait: 10_000, timeout: 20_000 },
});

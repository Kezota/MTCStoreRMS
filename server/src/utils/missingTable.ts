import { Prisma } from "@prisma/client";

/**
 * A table that is added by hand may not exist yet. The feature that needs it is
 * then off, but the shop keeps working. Any other error is passed on.
 */
export const ignoreMissingTable = (error: unknown, table: string) => {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2021"
  ) {
    console.error(`Table ${table} is missing, so its feature is off`);
    return;
  }
  throw error;
};

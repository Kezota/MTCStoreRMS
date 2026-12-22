import { createHash, createHmac } from "crypto";

/**
 * Key that signs the logins. Without JWT_SECRET it is derived from the database
 * address, which is also secret, never from a fixed text anyone could guess.
 */
export const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (!process.env.DATABASE_URL) throw new Error("JWT_SECRET is not set");
  return createHash("sha256")
    .update(`mtc-login:${process.env.DATABASE_URL}`)
    .digest("hex");
};

/**
 * Short code stored in each login. It changes with the password, so changing a
 * password ends every login made with the old one.
 */
export const passwordStamp = (passwordHash: string) =>
  createHmac("sha256", getJwtSecret())
    .update(passwordHash)
    .digest("hex")
    .slice(0, 16);

import { Request } from "express";
import { prisma } from "../config/config";
import { AppError } from "../utils/http/AppError";
import { ignoreMissingTable } from "../utils/missingTable";

const WINDOW_MINUTES = 15;
const MAX_PER_ACCOUNT = 10;
// Everyone in the shop shares one internet address, so this one is wider
const MAX_PER_ADDRESS = 50;

const addressOf = (req: Request) =>
  (
    String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() ||
    req.socket.remoteAddress ||
    "-"
  ).slice(0, 45);

/**
 * Count this attempt and refuse it after too many wrong passwords. It is stored
 * before the password is checked, so many tries at once are all counted.
 */
export const countLoginAttempt = async (req: Request, username: string) => {
  try {
    const ip = addressOf(req);
    const attempt = await prisma.loginAttempt.create({
      data: { username: username.slice(0, 50), ip },
    });
    const earlier = {
      ip,
      id: { lt: attempt.id },
      createdAt: { gte: new Date(Date.now() - WINDOW_MINUTES * 60 * 1000) },
    };
    const [account, address] = await Promise.all([
      prisma.loginAttempt.count({
        where: { ...earlier, username: attempt.username },
      }),
      prisma.loginAttempt.count({ where: earlier }),
    ]);

    if (account >= MAX_PER_ACCOUNT || address >= MAX_PER_ADDRESS) {
      // A refused try is not counted, so the wait does not keep growing
      await prisma.loginAttempt.deleteMany({ where: { id: attempt.id } });
      throw new AppError(
        `Terlalu banyak percobaan login. Coba lagi ${WINDOW_MINUTES} menit lagi.`,
        429,
      );
    }
  } catch (error) {
    ignoreMissingTable(error, "login_attempts");
  }
};

/**
 * A correct password clears the count, along with everyone's old attempts
 */
export const clearLoginAttempts = async (req: Request, username: string) => {
  try {
    await prisma.loginAttempt.deleteMany({
      where: {
        OR: [
          { username: username.slice(0, 50), ip: addressOf(req) },
          { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
        ],
      },
    });
  } catch (error) {
    ignoreMissingTable(error, "login_attempts");
  }
};

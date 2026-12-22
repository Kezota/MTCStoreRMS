import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../config/config";
import { getJwtSecret, passwordStamp } from "../config/auth";
import { AppError } from "../utils/http/AppError";
import {
  canStaffEdit,
  hideMoneyFromStaff,
  STAFF_EDIT_MINUTES,
} from "./staffPrivacy";

interface JwtPayload {
  id: number;
  username: string;
  role: string;
  stamp?: string;
}

/**
 * Middleware to verify JWT token and protect routes
 */
export const protect = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new AppError("Silakan login dulu.", 401);
    }

    const token = authHeader.split(" ")[1];

    // Verify token
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;

    // A deleted account or a changed password ends the login right away
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });

    if (!user || decoded.stamp !== passwordStamp(user.password)) {
      throw new AppError("Login sudah berakhir. Silakan login lagi.", 401);
    }

    // The role comes from the database, so a changed role also counts right away
    (req as any).user = {
      id: user.id,
      username: user.username,
      nama: user.nama,
      role: user.role,
    };

    if (user.role !== "ADMIN") hideMoneyFromStaff(req, res, user.id);

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      next(new AppError("Login sudah berakhir. Silakan login lagi.", 401));
    } else if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError("Login sudah berakhir. Silakan login lagi.", 401));
    } else {
      next(error);
    }
  }
};

/**
 * Middleware to restrict access to specific roles
 */
export const restrictTo = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const userRole = (req as any).user?.role;

    if (!userRole || !roles.includes(userRole)) {
      return next(
        new AppError("You do not have permission to perform this action", 403),
      );
    }

    next();
  };
};

/**
 * Karyawan can only edit a sale they entered themselves, for a short time after
 * entering it. Admins can always edit.
 */
export const checkPenjualanEdit = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = (req as any).user;

    if (user?.role === "ADMIN") {
      return next();
    }

    const penjualan = await prisma.penjualan.findUnique({
      where: { id: parseInt(req.params.id) },
      select: { userId: true, createdAt: true },
    });

    if (!penjualan) {
      throw new AppError("Penjualan tidak ditemukan", 404);
    }

    if (penjualan.userId !== user.id) {
      throw new AppError(
        "Penjualan ini diinput orang lain, jadi cuma admin yang bisa mengubahnya.",
        403,
      );
    }

    if (!canStaffEdit(penjualan, user.id)) {
      throw new AppError(
        `Sudah lewat ${STAFF_EDIT_MINUTES} menit, jadi cuma admin yang bisa mengubahnya.`,
        403,
      );
    }

    next();
  } catch (error) {
    next(error);
  }
};

import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/config";
import { AppError } from "../utils/http/AppError";
import { ignoreMissingTable } from "../utils/missingTable";

const auditQuerySchema = z.object({
  entity: z.enum(["PENJUALAN", "STOK", "CUSTOMER", "AKUN"]).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});

/**
 * Get the history of edits and deletes, newest first (Admin only)
 */
export const getAuditLogs = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const query = auditQuerySchema.safeParse(req.query);
    if (!query.success) throw new AppError("Filter riwayat tidak valid", 400);
    const { entity, search, page, limit } = query.data;

    const where: Prisma.AuditLogWhereInput = {
      entity,
      ...(search && {
        OR: [
          { title: { contains: search } },
          { userNama: { contains: search } },
        ],
      }),
    };

    const [total, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { id: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]).catch((error) => {
      ignoreMissingTable(error, "audit_logs");
      throw new AppError("Tabel audit_logs belum dibuat di database.", 503);
    });

    res.json({
      status: "success",
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      data: logs.map((log) => ({ ...log, changes: JSON.parse(log.changes) })),
    });
  } catch (error) {
    next(error);
  }
};

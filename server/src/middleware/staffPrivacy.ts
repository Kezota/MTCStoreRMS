import { Request, Response } from "express";
import { AppError } from "../utils/http/AppError";

// How long karyawan can still correct a sale they entered
export const STAFF_EDIT_MINUTES = 10;

/**
 * Karyawan can correct their own sale for a short time after entering it
 */
export const canStaffEdit = (
  sale: { userId?: number | null; createdAt?: Date | string },
  staffId: number,
) =>
  sale.userId === staffId &&
  !!sale.createdAt &&
  Date.now() - new Date(sale.createdAt).getTime() <=
    STAFF_EDIT_MINUTES * 60 * 1000;

// Never sent to karyawan
const HIDDEN = new Set([
  "modalAwal",
  "modalFinal",
  "cashback",
  "profit",
  "profitThisMonth",
  "salesThisMonth",
]);

// Sent only for a sale they can still edit, because the form needs them
const HIDDEN_UNLESS_EDITABLE = new Set(["hargaJual", "diskon"]);

const MONEY_FILTERS = [
  "minModalAwal",
  "maxModalAwal",
  "minModalFinal",
  "maxModalFinal",
  "minHargaJual",
  "maxHargaJual",
  "minProfit",
  "maxProfit",
];

/**
 * Take the shop's money figures out of every answer sent to karyawan. Done here
 * for all routes at once, so a new route can't forget it.
 */
export const hideMoneyFromStaff = (
  req: Request,
  res: Response,
  staffId: number,
) => {
  // Filtering or sorting on a hidden number would still give it away
  const sortFields = String(req.query.sortBy ?? "")
    .split(",")
    .map((field) => field.trim());
  if (
    MONEY_FILTERS.some((name) => req.query[name] !== undefined) ||
    sortFields.some((f) => HIDDEN.has(f) || HIDDEN_UNLESS_EDITABLE.has(f))
  ) {
    throw new AppError("Data ini cuma bisa dilihat admin", 403);
  }

  res.json = (body) =>
    res.type("json").send(
      JSON.stringify(body, function (key, value) {
        if (HIDDEN.has(key)) return undefined;
        if (HIDDEN_UNLESS_EDITABLE.has(key) && !canStaffEdit(this, staffId)) {
          return undefined;
        }
        return value;
      }),
    );
};

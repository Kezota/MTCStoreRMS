import { z } from "zod";

// Create Inventory Schema
export const createInventorySchema = z.preprocess(
  (input) => {
    if (input && typeof input === "object") {
      const data = input as Record<string, unknown>;
      return {
        tanggalMasuk: data.tanggalMasuk ?? data.tanggal_masuk,
        imei: data.imei,
        brand: data.brand,
        namaHP: data.namaHP ?? data.nama_hp,
        warna: data.warna,
        modalAwal: data.modalAwal ?? data.modal_awal,
        cashback: data.cashback,
        modalFinal: data.modalFinal ?? data.modal_final,
      };
    }
    return input;
  },
  z.object({
    tanggalMasuk: z
      .string()
      .min(1, "Tanggal masuk harus diisi")
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal masuk tidak valid"),
    imei: z
      .string()
      .min(1, "IMEI harus diisi")
      .max(20, "IMEI maksimal 20 huruf"),
    brand: z
      .string()
      .min(1, "Brand harus diisi")
      .max(50, "Brand maksimal 50 huruf"),
    namaHP: z
      .string()
      .min(1, "Nama HP harus diisi")
      .max(100, "Nama HP maksimal 100 huruf"),
    warna: z.string().max(50, "Warna maksimal 50 huruf").optional().nullable(),
    modalAwal: z.number("Modal awal harus diisi").positive("Modal awal harus diisi dan harus positif"),
    cashback: z
      .number()
      .nonnegative("Cashback tidak boleh minus")
      .optional()
      .nullable(),
    modalFinal: z.number().positive("Modal final harus lebih dari 0").optional(),
  }),
);

// Update Inventory Schema
export const updateInventorySchema = z.preprocess(
  (input) => {
    if (input && typeof input === "object") {
      const data = input as Record<string, unknown>;
      const hasKey = (key: string) =>
        Object.prototype.hasOwnProperty.call(data, key);
      const emptyToUndefined = (val: unknown) => (val === "" ? undefined : val);
      const output: Record<string, unknown> = {};

      if (hasKey("tanggalMasuk") || hasKey("tanggal_masuk")) {
        const val = emptyToUndefined(data.tanggalMasuk ?? data.tanggal_masuk);
        if (val !== undefined) output.tanggalMasuk = val;
      }

      if (hasKey("imei")) {
        const val = emptyToUndefined(data.imei);
        if (val !== undefined) output.imei = val;
      }

      if (hasKey("brand")) {
        const val = emptyToUndefined(data.brand);
        if (val !== undefined) output.brand = val;
      }

      if (hasKey("namaHP") || hasKey("nama_hp")) {
        const val = emptyToUndefined(data.namaHP ?? data.nama_hp);
        if (val !== undefined) output.namaHP = val;
      }

      if (hasKey("warna")) {
        const val = emptyToUndefined(data.warna);
        if (val !== undefined) output.warna = val;
      }

      if (hasKey("modalAwal") || hasKey("modal_awal")) {
        const val = emptyToUndefined(data.modalAwal ?? data.modal_awal);
        if (val !== undefined) output.modalAwal = val;
      }

      if (hasKey("cashback")) {
        const val = emptyToUndefined(data.cashback);
        if (val !== undefined) output.cashback = val;
      }

      if (hasKey("modalFinal") || hasKey("modal_final")) {
        const val = emptyToUndefined(data.modalFinal ?? data.modal_final);
        if (val !== undefined) output.modalFinal = val;
      }

      if (hasKey("status")) {
        const val = emptyToUndefined(data.status);
        if (val !== undefined) output.status = val;
      }
      return output;
    }

    return input;
  },
  z.object({
    tanggalMasuk: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal masuk tidak valid")
      .optional(),
    imei: z.string().max(20, "IMEI maksimal 20 huruf").optional(),
    brand: z.string().max(50, "Brand maksimal 50 huruf").optional(),
    namaHP: z.string().max(100, "Nama HP maksimal 100 huruf").optional(),
    warna: z.string().max(50, "Warna maksimal 50 huruf").optional().nullable(),
    modalAwal: z
      .union([z.number(), z.string()])
      .optional()
      .transform((val) => {
        if (typeof val === "string") return parseFloat(val);
        return val;
      }),
    cashback: z
      .union([z.number(), z.string()])
      .optional()
      .nullable()
      .transform((val) => {
        if (val === null || val === undefined) return null;
        if (typeof val === "string") return parseFloat(val);
        return val;
      }),
    modalFinal: z
      .union([z.number(), z.string()])
      .optional()
      .nullable()
      .transform((val) => {
        if (val === null || val === undefined || val === "") return undefined;
        if (typeof val === "string") {
          const parsed = parseFloat(val);
          return isNaN(parsed) || parsed === 0 ? undefined : parsed;
        }
        return val === 0 ? undefined : val;
      }),
    status: z.enum(["READY", "TERJUAL"]).optional(),
  }),
);

// Query Filters Schema
export const inventoryQuerySchema = z.object({
  // Filters
  status: z.enum(["READY", "TERJUAL"]).optional(),
  brand: z.string().optional(),
  search: z.string().optional(),
  imei: z.string().optional(),
  namaHP: z.string().optional(),
  warna: z.string().optional(),
  tanggalMasuk: z.string().optional(), // Filter by exact date (YYYY-MM-DD)
  minModalAwal: z.string().optional(),
  maxModalAwal: z.string().optional(),
  minModalFinal: z.string().optional(),
  maxModalFinal: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),

  // Pagination
  page: z.string().optional().default("1"),
  limit: z.string().optional(),

  // Sorting (supports multiple fields separated by comma)
  // Example: sortBy=tanggalMasuk,modalFinal&sortOrder=desc,asc
  sortBy: z.string().optional().default("tanggalMasuk"),
  sortOrder: z.string().optional().default("desc"),
});

export type CreateInventoryInput = z.infer<typeof createInventorySchema>;
export type UpdateInventoryInput = z.infer<typeof updateInventorySchema>;
export type InventoryQueryInput = z.infer<typeof inventoryQuerySchema>;

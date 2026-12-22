import { z } from "zod";

// Create Customer Schema
export const createCustomerSchema = z.object({
  nama: z.string().min(1, "Nama harus diisi").max(100, "Nama maksimal 100 huruf"),
  nomorHP: z
    .string()
    .min(10, "Nomor HP minimal 10 digit")
    .max(20, "Nomor HP maksimal 20 digit")
    .optional()
    .or(z.literal("")),
});

// Update Customer Schema
export const updateCustomerSchema = z.object({
  nama: z
    .string()
    .min(1, "Nama harus diisi")
    .max(100, "Nama maksimal 100 huruf")
    .optional(),
  nomorHP: z
    .string()
    .min(10, "Nomor HP minimal 10 digit")
    .max(20, "Nomor HP maksimal 20 digit")
    .optional()
    .or(z.literal("")),
});

// Query Filters Schema
export const customerQuerySchema = z.object({
  // Filters
  search: z.string().optional(),
  nomorHP: z.string().optional(),

  // Pagination
  page: z.string().optional().default("1"),
  limit: z.string().optional(),

  // Sorting
  sortBy: z.string().optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

// Customer Purchases Query Schema
export const customerPurchasesQuerySchema = z.object({
  // Filters
  search: z.string().optional(),
  nomorHP: z.string().optional(),
  namaHP: z.string().optional(),
  imei: z.string().optional(),
  brand: z.string().optional(),

  // Pagination
  page: z.string().optional().default("1"),
  limit: z.string().optional(),

  // Sorting (several fields separated by a comma)
  sortBy: z.string().optional().default("tanggal"),
  sortOrder: z
    .string()
    .regex(/^(asc|desc)(,(asc|desc))*$/, "Urutan tidak valid")
    .optional()
    .default("desc"),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type CustomerQueryInput = z.infer<typeof customerQuerySchema>;
export type CustomerPurchasesQueryInput = z.infer<
  typeof customerPurchasesQuerySchema
>;

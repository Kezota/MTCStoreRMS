import { MAIN_BRANDS } from "../utils/brands";
import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/config";
import { AppError } from "../utils/http/AppError";
import { customerSnapshot, writeAudit } from "../utils/audit";
import {
  createCustomerSchema,
  updateCustomerSchema,
  customerQuerySchema,
  customerPurchasesQuerySchema,
} from "../utils/validators/customerValidators";

const customerSafeSelect = {
  id: true,
  nama: true,
  nomorHP: true,
  createdAt: true,
};

const NO_DATE = new Date(0);

// What each column of the customer table sorts on
const purchaseSortValues: Record<string, (row: any) => string | number | Date> = {
  customerNama: (row) => row.customer.nama.toLowerCase(),
  customerNomorHP: (row) => row.customer.nomorHP || "",
  namaHP: (row) => row.inventory?.namaHP.toLowerCase() || "",
  imei: (row) => row.inventory?.imei || "",
  brand: (row) => row.inventory?.brand.toLowerCase() || "",
  tanggal: (row) => row.tanggal || NO_DATE,
  hargaJual: (row) => Number(row.hargaJual || 0),
  createdAt: (row) => row.createdAt || NO_DATE,
};

/**
 * Get all customer purchases with filters and pagination
 * Each row represents one purchase transaction or customer without purchase
 */
export const getAllCustomerPurchases = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Validate query parameters
    const queryValidation = customerPurchasesQuerySchema.safeParse(req.query);

    if (!queryValidation.success) {
      throw new AppError(
        queryValidation.error.issues.map((e) => e.message).join(", "),
        400,
      );
    }

    const {
      search,
      nomorHP,
      namaHP,
      imei,
      brand,
      page,
      limit,
      sortBy,
      sortOrder,
    } = queryValidation.data;

    // Build base customer filter
    const customerWhere: any = {};

    // Search by customer name or phone
    if (search) {
      customerWhere.OR = [
        { nama: { contains: search } },
        { nomorHP: { contains: search } },
      ];
    }

    // Filter by customer phone number
    if (nomorHP) {
      customerWhere.nomorHP = { contains: nomorHP };
    }

    // For inventory filters, we'll filter after getting the data
    // or do a separate query for customers with matching purchases

    // Pagination
    const pageNum = parseInt(page);
    const limitNum = limit ? parseInt(limit) : 10;

    // Get all customers matching filter
    const allCustomers = await prisma.customer.findMany({
      where: customerWhere,
      select: {
        ...customerSafeSelect,
        penjualan: {
          include: {
            inventory: true,
          },
          orderBy: {
            tanggal: "desc",
          },
        },
      },
    });

    // Flatten: create one row per purchase, or one row for customer without purchase
    const flattened: any[] = [];
    for (const customer of allCustomers) {
      if (customer.penjualan.length === 0) {
        // Customer without purchase
        flattened.push({
          id: null,
          tanggal: null,
          inventoryId: null,
          customerId: customer.id,
          hargaJual: null,
          diskon: null,
          profit: null,
          metodeBayar: null,
          keterangan: null,
          createdAt: customer.createdAt,
          customer: {
            id: customer.id,
            nama: customer.nama,
            nomorHP: customer.nomorHP,
            createdAt: customer.createdAt,
              updatedAt: null,
          },
          inventory: null,
        });
      } else {
        // Customer with purchases - create row for each purchase
        for (const penjualan of customer.penjualan) {
          flattened.push({
            id: penjualan.id,
            tanggal: penjualan.tanggal,
            inventoryId: penjualan.inventoryId,
            customerId: penjualan.customerId,
            hargaJual: penjualan.hargaJual,
            diskon: penjualan.diskon,
            profit: penjualan.profit,
            metodeBayar: penjualan.metodeBayar,
            keterangan: penjualan.keterangan,
            createdAt: penjualan.createdAt,
            customer: {
              id: customer.id,
              nama: customer.nama,
              nomorHP: customer.nomorHP,
              createdAt: customer.createdAt,
              updatedAt: null,
            },
            inventory: penjualan.inventory,
          });
        }
      }
    }

    // Apply inventory filters
    let filtered = flattened;
    if (namaHP) {
      filtered = filtered.filter(
        (item) =>
          item.inventory &&
          item.inventory.namaHP.toLowerCase().includes(namaHP.toLowerCase()),
      );
    }
    if (imei) {
      filtered = filtered.filter(
        (item) => item.inventory && item.inventory.imei.includes(imei),
      );
    }
    if (brand) {
      filtered = filtered.filter(
        (item) =>
          item.inventory &&
          (brand === "OTHERS"
            ? !MAIN_BRANDS.includes(item.inventory.brand.toUpperCase())
            : item.inventory.brand.toLowerCase().includes(brand.toLowerCase())),
      );
    }

    // Sorting - by the first field, then the next one for rows that are equal
    const orders = sortOrder.split(",");
    const sorts = sortBy.split(",").map((field, index) => ({
      value: purchaseSortValues[field] ?? purchaseSortValues.createdAt,
      direction: (orders[index] ?? orders[0]) === "asc" ? 1 : -1,
    }));
    filtered.sort((a, b) => {
      for (const { value, direction } of sorts) {
        const aVal = value(a);
        const bVal = value(b);
        if (aVal < bVal) return -direction;
        if (aVal > bVal) return direction;
      }
      return 0;
    });

    // Pagination
    const total = filtered.length;
    const skip = (pageNum - 1) * limitNum;
    const paginated = filtered.slice(skip, skip + limitNum);

    res.json({
      status: "success",
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
      data: paginated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all customers with filters and pagination
 */
export const getAllCustomers = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Validate query parameters
    const queryValidation = customerQuerySchema.safeParse(req.query);

    if (!queryValidation.success) {
      throw new AppError(
        queryValidation.error.issues.map((e) => e.message).join(", "),
        400,
      );
    }

    const { search, nomorHP, page, limit, sortBy, sortOrder } =
      queryValidation.data;

    // Build filter object
    const where: any = {};

    // Search by name or phone
    if (search) {
      where.OR = [
        { nama: { contains: search } },
        { nomorHP: { contains: search } },
      ];
    }

    // Filter by exact phone number
    if (nomorHP) {
      where.nomorHP = { contains: nomorHP };
    }

    // Pagination
    const pageNum = parseInt(page);
    const limitNum = limit ? parseInt(limit) : undefined;
    const skip = limitNum ? (pageNum - 1) * limitNum : undefined;

    // Sorting
    const allowedSortFields = ["id", "nama", "nomorHP", "createdAt"];
    const sortByField = allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";
    const sortOrderValue =
      sortOrder === "asc" || sortOrder === "desc" ? sortOrder : "desc";

    // Get total count
    const total = await prisma.customer.count({ where });

    // Get paginated data
    const customers = await prisma.customer.findMany({
      where,
      orderBy: { [sortByField]: sortOrderValue },
      skip,
      take: limitNum,
      select: customerSafeSelect,
    });

    res.json({
      status: "success",
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: limitNum ? Math.ceil(total / limitNum) : 1,
      },
      data: customers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single customer by ID
 */
export const getCustomerById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    const customer = await prisma.customer.findUnique({
      where: { id: parseInt(id) },
      select: customerSafeSelect,
    });

    if (!customer) {
      throw new AppError("Customer tidak ditemukan", 404);
    }

    res.json({
      status: "success",
      data: customer,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create new customer
 */
export const createCustomer = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Validate request body
    const validation = createCustomerSchema.safeParse(req.body);

    if (!validation.success) {
      throw new AppError(
        validation.error.issues.map((e) => e.message).join(", "),
        400,
      );
    }

    const { nama, nomorHP } = validation.data;

    // Check if phone number already exists
    const existingCustomer = nomorHP
      ? await prisma.customer.findFirst({
          where: { nomorHP },
          select: {
            id: true,
          },
        })
      : null;

    if (existingCustomer) {
      throw new AppError("Nomor HP ini sudah dipakai customer lain", 400);
    }

    const customer = await prisma.customer.create({
      data: {
        nama,
        nomorHP: nomorHP || "",
      },
    });

    res.status(201).json({
      status: "success",
      message: "Customer berhasil ditambahkan",
      data: customer,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update customer
 */
export const updateCustomer = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    // Validate request body
    const validation = updateCustomerSchema.safeParse(req.body);

    if (!validation.success) {
      throw new AppError(
        validation.error.issues.map((e) => e.message).join(", "),
        400,
      );
    }

    const { nama, nomorHP } = validation.data;

    // Check if customer exists
    const existingCustomer = await prisma.customer.findUnique({
      where: { id: parseInt(id) },
      select: {
        id: true,
        nama: true,
        nomorHP: true,
      },
    });

    if (!existingCustomer) {
      throw new AppError("Customer tidak ditemukan", 404);
    }

    // If updating phone number, check if it already exists
    if (nomorHP && nomorHP !== existingCustomer.nomorHP) {
      const duplicatePhone = await prisma.customer.findFirst({
        where: { nomorHP },
        select: {
          id: true,
        },
      });

      if (duplicatePhone) {
        throw new AppError("Nomor HP ini sudah dipakai customer lain", 400);
      }
    }

    // Build update data
    const updateData: any = {};
    if (nama !== undefined && nama !== null) updateData.nama = nama;
    if (nomorHP !== undefined && nomorHP !== null) updateData.nomorHP = nomorHP;

    const customer = await prisma.$transaction(async (tx) => {
      const updated = await tx.customer.update({
        where: { id: parseInt(id) },
        data: updateData,
      });

      await writeAudit(tx, req, {
        entity: "CUSTOMER",
        entityId: updated.id,
        title: updated.nama,
        before: customerSnapshot(existingCustomer),
        after: customerSnapshot(updated),
      });

      return updated;
    });

    res.json({
      status: "success",
      message: "Customer berhasil diperbarui",
      data: customer,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete customer
 */
export const deleteCustomer = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    // Check if customer exists
    const existingCustomer = await prisma.customer.findUnique({
      where: { id: parseInt(id) },
      select: {
        id: true,
        nama: true,
        nomorHP: true,
      },
    });

    if (!existingCustomer) {
      throw new AppError("Customer tidak ditemukan", 404);
    }

    await prisma.$transaction(async (tx) => {
      await tx.customer.delete({
        where: { id: parseInt(id) },
      });

      await writeAudit(tx, req, {
        entity: "CUSTOMER",
        entityId: existingCustomer.id,
        title: existingCustomer.nama,
        before: customerSnapshot(existingCustomer),
      });
    });

    res.json({
      status: "success",
      message: "Customer berhasil dihapus",
    });
  } catch (error) {
    next(error);
  }
};

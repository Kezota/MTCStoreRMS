import { Request } from "express";
import { Customer, InventoryHP, Penjualan, Prisma, User } from "@prisma/client";
import { ignoreMissingTable } from "./missingTable";

// What a record looks like in the history: label -> readable value
type Snapshot = Record<string, string>;

const EMPTY = "-";

const rupiah = (value: unknown) =>
  `Rp ${Number(value ?? 0).toLocaleString("id-ID")}`;
const optionalRupiah = (value: unknown) =>
  Number(value ?? 0) ? rupiah(value) : EMPTY;
const tanggal = (value: Date) =>
  value.toISOString().slice(0, 10).split("-").reverse().join("/");
const text = (value?: string | null) => value?.trim().slice(0, 500) || EMPTY;

export const phoneTitle = (hp: InventoryHP) =>
  `${hp.brand} ${hp.namaHP} (${hp.imei})`;

export const saleSnapshot = (
  sale: Penjualan & { inventory: InventoryHP; customer: Customer | null },
): Snapshot => ({
  Tanggal: tanggal(sale.tanggal),
  HP: phoneTitle(sale.inventory),
  Customer: sale.customer
    ? [sale.customer.nama, sale.customer.nomorHP].filter(Boolean).join(" ")
    : EMPTY,
  "Harga jual": rupiah(sale.hargaJual),
  Diskon: optionalRupiah(sale.diskon),
  Profit: rupiah(sale.profit),
  Bayar: sale.metodeBayar.replace("TRANSFER_", "TF "),
  Catatan: text(sale.keterangan),
});

export const phoneSnapshot = (hp: InventoryHP): Snapshot => ({
  "Tanggal masuk": tanggal(hp.tanggalMasuk),
  IMEI: hp.imei,
  Brand: hp.brand,
  "Nama HP": hp.namaHP,
  Warna: text(hp.warna),
  "Modal awal": rupiah(hp.modalAwal),
  Cashback: optionalRupiah(hp.cashback),
  "Modal final": rupiah(hp.modalFinal),
  Status: hp.status,
});

export const customerSnapshot = (customer: {
  nama: string;
  nomorHP: string | null;
}): Snapshot => ({
  Nama: customer.nama,
  "Nomor HP": text(customer.nomorHP),
});

// The password itself is never written down
export const accountSnapshot = (
  user: Pick<User, "username" | "nama" | "role">,
): Snapshot => ({
  Nama: user.nama,
  Username: user.username,
  Role: user.role,
});

/**
 * Write one line in the history. Give `before` and `after` for an edit, only
 * `before` for a delete, only `after` for something new. Use the transaction of
 * the change itself, so there is never a change without its line.
 */
export const writeAudit = async (
  db: Prisma.TransactionClient,
  req: Request,
  entry: {
    entity: "PENJUALAN" | "STOK" | "CUSTOMER" | "AKUN";
    entityId: number;
    title: string;
    before?: Snapshot;
    after?: Snapshot;
  },
) => {
  const { before, after } = entry;
  const changes = Object.keys({ ...before, ...after })
    .map((label) => ({
      label,
      from: before?.[label] ?? "",
      to: after?.[label] ?? "",
    }))
    .filter(({ from, to }) =>
      before && after ? from !== to : (from || to) !== EMPTY,
    );

  // Saved without changing anything
  if (changes.length === 0) return;

  const user = (req as any).user;
  try {
    await db.auditLog.create({
      data: {
        userId: user.id,
        userNama: user.nama,
        action: before && after ? "EDIT" : before ? "HAPUS" : "TAMBAH",
        entity: entry.entity,
        entityId: entry.entityId,
        title: entry.title.slice(0, 255),
        changes: JSON.stringify(changes),
      },
    });
  } catch (error) {
    ignoreMissingTable(error, "audit_logs");
  }
};

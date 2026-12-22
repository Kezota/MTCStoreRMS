import { API } from "@/lib/API";
import type {
  CreateInventoryRequest,
  UpdateInventoryRequest,
  InventoryItem,
} from "@/lib/types";
import { useSave } from "./useSave";

export const useCreateInventoryMutation = () =>
  useSave<InventoryItem, CreateInventoryRequest>((payload) => API.post("/inventory", payload), {
    success: "HP berhasil ditambahkan",
    error: "Gagal menambahkan HP",
  });

export const useCreateBulkInventoryMutation = () =>
  useSave<InventoryItem[], { items: CreateInventoryRequest[] }>(
    (payload) => API.post("/inventory/bulk", payload),
    {
      success: "HP berhasil ditambahkan",
      error: "Gagal menambahkan HP",
    },
  );

export const useUpdateInventoryMutation = () =>
  useSave<InventoryItem, { id: number; payload: UpdateInventoryRequest }>(
    ({ id, payload }) => API.patch(`/inventory/${id}`, payload),
    {
      success: "HP berhasil diperbarui",
      error: "Gagal memperbarui HP",
    },
  );

export const useDeleteInventoryMutation = () =>
  useSave<null, number>((id) => API.delete(`/inventory/${id}`), {
    success: "HP berhasil dihapus",
    error: "Gagal menghapus HP",
  });

import { API } from "@/lib/API";
import type {
  CreatePenjualanRequest,
  UpdatePenjualanRequest,
  PenjualanItem,
} from "@/lib/types";
import { useSave } from "./useSave";

export const useCreatePenjualanMutation = () =>
  useSave<PenjualanItem, CreatePenjualanRequest>((payload) => API.post("/penjualan", payload), {
    success: "Penjualan berhasil ditambahkan",
    error: "Gagal menambahkan penjualan",
  });

export const useUpdatePenjualanMutation = () =>
  useSave<PenjualanItem, { id: number; payload: UpdatePenjualanRequest }>(
    ({ id, payload }) => API.patch(`/penjualan/${id}`, payload),
    {
      success: "Penjualan berhasil diperbarui",
      error: "Gagal memperbarui penjualan",
    },
  );

export const useDeletePenjualanMutation = () =>
  useSave<null, number>((id) => API.delete(`/penjualan/${id}`), {
    success: "Penjualan berhasil dihapus",
    error: "Gagal menghapus penjualan",
  });

import { API } from "@/lib/API";
import type {
  CreateCustomerRequest,
  UpdateCustomerRequest,
  Customer,
} from "@/lib/types";
import { useSave } from "./useSave";

export const useCreateCustomerMutation = () =>
  useSave<Customer, CreateCustomerRequest>((payload) => API.post("/customers", payload), {
    success: "Customer berhasil ditambahkan",
    error: "Gagal menambahkan customer",
  });

export const useUpdateCustomerMutation = () =>
  useSave<Customer, { id: number; payload: UpdateCustomerRequest }>(
    ({ id, payload }) => API.patch(`/customers/${id}`, payload),
    {
      success: "Customer berhasil diperbarui",
      error: "Gagal memperbarui customer",
    },
  );

export const useDeleteCustomerMutation = () =>
  useSave<null, number>((id) => API.delete(`/customers/${id}`), {
    success: "Customer berhasil dihapus",
    error: "Gagal menghapus customer",
  });

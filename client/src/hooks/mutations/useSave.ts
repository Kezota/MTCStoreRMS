import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosResponse } from "axios";
import { errorText } from "@/lib/errorText";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { showToast } from "@/lib/toast";
import type { SuccessResponse } from "@/lib/types";

/**
 * Create, edit or delete something, tell the user how it went, and refresh the
 * lists. A sale also changes the stock and the customers, so all of them are
 * refreshed. This happens after a failure too: with bad signal the change may
 * have been saved even though the answer never arrived.
 */
export const useSave = <TData, TVariables>(
  request: (
    variables: TVariables,
  ) => Promise<AxiosResponse<SuccessResponse<TData>>>,
  text: { success: string; error: string },
) => {
  const queryClient = useQueryClient();

  return useMutation<SuccessResponse<TData>, unknown, TVariables>({
    mutationFn: async (variables) => (await request(variables)).data,
    onSuccess: (data) => showToast.success(data.message || text.success),
    onError: (error) => showToast.error(errorText(error, text.error)),
    onSettled: () => {
      const { inventory, penjualan, customers, dashboard } = QUERY_KEYS;
      for (const { all } of [inventory, penjualan, customers, dashboard]) {
        queryClient.invalidateQueries({ queryKey: all });
      }
    },
  });
};

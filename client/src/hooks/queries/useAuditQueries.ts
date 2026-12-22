import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { API } from "@/lib/API";
import { QUERY_KEYS } from "@/lib/queryKeys";
import type { AuditLogResponse } from "@/lib/types";

interface UseGetAuditLogsParams {
  page: number;
  limit: number;
  entity?: string;
  search?: string;
}

// No staleTime: opening the page always asks for the latest changes
export const useGetAuditLogs = (params: UseGetAuditLogsParams) =>
  useQuery({
    queryKey: [...QUERY_KEYS.audit.all, params],
    queryFn: async () => {
      const response = await API.get<AuditLogResponse>("/audit", { params });
      return response.data;
    },
    placeholderData: keepPreviousData,
    retry: 1,
  });

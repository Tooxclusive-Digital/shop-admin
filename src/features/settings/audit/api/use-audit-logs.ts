"use client";

import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useQuery } from "@tanstack/react-query";
import { AuditLog } from "../types/audit.type";
import { useSession } from "next-auth/react";

export type AuditLogPage = {
  items: AuditLog[];
  total: number;
  limit: number;
  offset: number;
};

/**
 * One page of the audit log, searched and counted on the server, so the
 * table can page through a company's whole history rather than the newest
 * fifty entries it used to fetch.
 */
export function useAuditLogs(params: {
  limit: number;
  offset: number;
  search?: string;
  /** Off when the table was handed its rows and fetches nothing. */
  enabled?: boolean;
}) {
  const { status, data: session } = useSession();
  const axiosInstance = useAxiosAuth();

  const normalized = {
    limit: params.limit,
    offset: params.offset,
    search: params.search?.trim() || undefined,
  };

  const query = useQuery<AuditLogPage>({
    queryKey: ["audit-logs", normalized],
    queryFn: async () => {
      const res = await axiosInstance.get("/api/audit/logs/page", {
        params: normalized,
      });
      return res.data.data as AuditLogPage;
    },
    enabled: (params.enabled ?? true) && !!session?.backendTokens?.accessToken,
    // Keep the current page on screen while the next one loads.
    placeholderData: (prev) => prev,
  });

  return {
    ...query,
    logs: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    status,
  };
}

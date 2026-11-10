/* eslint-disable @typescript-eslint/no-explicit-any */
// features/invoices/hooks/use-invoice-counts.ts
import { useQueries } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";

async function fetchCount(
  axios: AxiosInstance,
  storeId: string | null,
  status?: string,
  locationId?: string,
): Promise<number> {
  const params: Record<string, any> = { limit: 1, offset: 0 };
  if (status) params.status = status;
  if (storeId) params.storeId = storeId;
  if (locationId) params.locationId = locationId;

  const res = await axios.get("/api/invoices", { params });
  return Number(res.data.data?.count ?? 0);
}

export function useInvoiceCountsForTabs(
  session: Session | null,
  axios: AxiosInstance,
  storeId: string | null,
  locationId?: string,
) {
  const enabled = !!session?.backendTokens?.accessToken;

  const queries = useQueries({
    queries: [
      { key: "all", status: undefined },
      { key: "draft", status: "draft" },
      { key: "issued", status: "issued" },
      { key: "partially_paid", status: "partially_paid" },
      { key: "paid", status: "paid" },
    ].map(({ key, status }) => ({
      queryKey: ["invoices", "count", key, storeId, locationId ?? "all"],
      enabled,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      queryFn: () => fetchCount(axios, storeId, status, locationId),
    })),
  });

  return {
    all: queries[0].data ?? 0,
    draft: queries[1].data ?? 0,
    issued: queries[2].data ?? 0,
    partiallyPaid: queries[3].data ?? 0,
    paid: queries[4].data ?? 0,
    isLoading: enabled && queries.some((q) => q.isLoading),
  };
}

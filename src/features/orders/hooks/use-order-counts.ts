import { useQuery } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";

type StatusCountsResponse = {
  all: number;
  byStatus: Record<string, number>;
};

export function useOrderCountsForTabs(
  session: Session | null,
  axios: AxiosInstance,
  storeId: string | null,
  locationId?: string,
  /** Only this customer's orders. */
  customerId?: string,
) {
  const enabled = !!session?.backendTokens?.accessToken && !!storeId;

  const query = useQuery({
    queryKey: [
      "orders",
      "status-counts",
      storeId,
      locationId ?? "all",
      customerId ?? "all",
    ],
    enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<StatusCountsResponse> => {
      const res = await axios.get("/api/orders/status-counts", {
        params: { storeId, locationId, customerId },
      });
      return res.data.data;
    },
  });

  const byStatus = query.data?.byStatus ?? {};

  return {
    all: query.data?.all ?? 0,
    draft: byStatus.draft ?? 0,
    onHold: byStatus.pending_payment ?? 0,
    paid: byStatus.paid ?? 0,
    layBuy: byStatus.lay_buy ?? 0,
    awaitingDispatch: byStatus.awaiting_dispatch ?? 0,
    refunded: byStatus.refunded ?? 0,
    fulfilled: byStatus.fulfilled ?? 0,
    cancelled: byStatus.cancelled ?? 0,
    isLoading: enabled && query.isLoading,
  };
}

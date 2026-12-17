// features/orders/hooks/use-orders-total-count.ts
import { useQuery } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";

/**
 * The Orders badge: paid orders still to be fulfilled, the work the team
 * can do now (Shopify's badge counts the same). Paid, plus those sent to
 * the warehouse and waiting on dispatch. Orders still waiting on the
 * customer to pay aren't counted: they're in the On hold tab.
 */
const STATUSES_TO_FULFIL = ["paid", "awaiting_dispatch"];

export function useOrdersTotalCount(
  session: Session | null,
  axios: AxiosInstance,
  storeId: string | null = null,
  enabledOverride = true,
  /** The location the orders list opens on (useListLocation): the count
   *  matches what that list shows. Undefined: every location. */
  locationId?: string,
) {
  return useQuery({
    queryKey: ["orders", "count", "to-fulfil", storeId, locationId ?? "all"],
    enabled:
      !!session?.backendTokens?.accessToken && !!storeId && enabledOverride,
    queryFn: async (): Promise<number> => {
      const results = await Promise.all(
        STATUSES_TO_FULFIL.map((status) =>
          axios
            .get("/api/orders", {
              params: { limit: 1, offset: 0, status, storeId, locationId },
            })
            .then((res) => Number(res.data.data.count ?? 0)),
        ),
      );

      return results.reduce((sum, count) => sum + count, 0);
    },
    staleTime: 30_000,
  });
}

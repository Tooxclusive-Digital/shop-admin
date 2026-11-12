import { useQuery } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";

export function useQuotesTotalCount(
  session: Session | null,
  axios: AxiosInstance,
  storeId: string | null = null,
  enabledOverride = true,
  /** The location the quotes list opens on (useListLocation): the count
   *  matches what that list shows. Undefined: every location. */
  locationId?: string,
) {
  return useQuery({
    queryKey: ["quotes", "count", "total", storeId, locationId ?? "all"],
    enabled:
      !!session?.backendTokens?.accessToken && !!storeId && enabledOverride,
    queryFn: async (): Promise<number> => {
      const res = await axios.get("/api/quotes", {
        params: {
          storeId,
          locationId,
          limit: 1,
          offset: 0,
          // show ONLY actionable quotes in sidebar
          status: "new",
        },
      });

      return Number(res.data.data.count ?? 0);
    },
    staleTime: 30_000, // keeps sidebar stable
    refetchOnWindowFocus: false,
    retry: false,
  });
}

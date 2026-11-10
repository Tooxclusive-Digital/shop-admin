import { useQuery } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";

type StatusCountsResponse = {
  all: number;
  byStatus: Record<string, number>;
};

export function useQuoteCountsForTabs(
  session: Session | null,
  axios: AxiosInstance,
  storeId: string | null,
  locationId?: string,
) {
  const enabled = !!session?.backendTokens?.accessToken && !!storeId;

  const query = useQuery({
    queryKey: ["quotes", "status-counts", storeId, locationId ?? "all"],
    enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<StatusCountsResponse> => {
      const res = await axios.get("/api/quotes/status-counts", {
        params: { storeId, locationId },
      });
      return res.data.data;
    },
  });

  const byStatus = query.data?.byStatus ?? {};

  return {
    all: query.data?.all ?? 0,
    new: byStatus.new ?? 0,
    inProgress: byStatus.in_progress ?? 0,
    converted: byStatus.converted ?? 0,
    archived: byStatus.archived ?? 0,
    isLoading: enabled && query.isLoading,
  };
}

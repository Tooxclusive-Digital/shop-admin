import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import type { Session } from "next-auth";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { extractErrorMessage } from "@/shared/utils/error-handler";
import type {
  StockCountDetail,
  StockCountListItem,
} from "../types/stock-count.type";

export function useStockCounts(
  storeId: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["inventory", "counts", storeId ?? "all"],
    enabled: !!storeId && !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<StockCountListItem[]> => {
      const res = await axios.get("/api/inventory/counts", {
        params: { storeId },
      });
      return res.data.data;
    },
  });
}

export function useStockCount(
  countId: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["inventory", "counts", "detail", countId],
    enabled: !!countId && !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<StockCountDetail> => {
      const res = await axios.get(`/api/inventory/counts/${countId}`);
      return res.data.data;
    },
  });
}

export type CountedLine = { productVariantId: string; counted: number | null };

/**
 * Starting, saving, applying and cancelling a count. Each throws an Error
 * with the backend's message, for the page to show; saving is quiet (it
 * runs before Complete too), the rest say what happened.
 */
export function useStockCountActions() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["inventory"] });

  const call = async <T>(run: () => Promise<{ data: { data: T } }>) => {
    try {
      const res = await run();
      return res.data.data;
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    }
  };

  return {
    start: async (input: { locationId: string; note?: string }) => {
      const created = await call<{ id: string; reference: string }>(() =>
        axios.post("/api/inventory/counts", input),
      );
      await refresh();
      return created;
    },
    save: async (countId: string, lines: CountedLine[]) => {
      const saved = await call<StockCountDetail>(() =>
        axios.patch(`/api/inventory/counts/${countId}/lines`, { lines }),
      );
      queryClient.setQueryData(["inventory", "counts", "detail", countId], saved);
      return saved;
    },
    complete: async (countId: string) => {
      const done = await call<StockCountDetail>(() =>
        axios.post(`/api/inventory/counts/${countId}/complete`),
      );
      toast.success("Count applied. Stock now matches what was counted.");
      await refresh();
      return done;
    },
    cancel: async (countId: string) => {
      const done = await call<StockCountDetail>(() =>
        axios.post(`/api/inventory/counts/${countId}/cancel`),
      );
      toast.success("Count cancelled. Stock wasn't changed.");
      await refresh();
      return done;
    },
  };
}

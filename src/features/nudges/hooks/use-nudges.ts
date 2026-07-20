import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import type { Nudge } from "../types/nudge.types";

export function useGetNudges(
  session: Session | null,
  axios: AxiosInstance,
  storeId: string | null,
) {
  const enabled = !!session?.backendTokens?.accessToken;

  return useQuery({
    queryKey: ["nudges", "active", storeId],
    enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<Nudge[]> => {
      const res = await axios.get("/api/admin/nudges", {
        params: storeId ? { storeId } : undefined,
      });
      return res.data.data;
    },
  });
}

export function useDismissNudge(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (nudgeId: string): Promise<void> => {
      await axios.post(`/api/admin/nudges/${nudgeId}/dismiss`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["nudges"] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

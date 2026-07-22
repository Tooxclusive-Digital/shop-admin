import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type { QuoteBranding } from "../types/quote-branding.type";

export function useGetQuoteBranding(
  storeId: string | null | undefined,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["quotes", "branding", storeId ?? "company"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<QuoteBranding | null> => {
      const res = await axios.get("/api/quotes/branding", {
        params: { storeId: storeId ?? null },
      });
      return res.data.data ?? null;
    },
  });
}

export function useUpsertQuoteBranding(
  storeId: string | null | undefined,
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      bannerUrl?: string | null;
      altPaymentMethod?: { label?: string; value?: string } | null;
      footerNote?: string | null;
    }) => {
      const res = await axios.post("/api/quotes/branding", {
        ...input,
        storeId: storeId ?? null,
      });
      return res.data.data as QuoteBranding;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quotes", "branding"] });
    },
  });
}

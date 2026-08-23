import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";

// Must match backend's INVOICING_ENABLED_SETTING_KEY
// (src/domains/billing/invoice/invoicing-enabled.ts).
const INVOICING_ENABLED_KEY = "billing.invoicing_enabled";

/**
 * Self-serve merchants default to off — orders just get "Record payment",
 * no invoice records — until they opt in here. Enterprise always has real
 * invoicing regardless of this flag, so this hook/toggle is only shown to
 * self-serve tiers in the UI.
 */
export function useGetInvoicingEnabled(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["company-settings", "key", INVOICING_ENABLED_KEY],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<boolean> => {
      const res = await axios.get("/api/company-settings/key", {
        params: { key: INVOICING_ENABLED_KEY },
      });
      return (res.data.data ?? res.data)?.value === true;
    },
  });
}

export function useSetInvoicingEnabled(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (enabled: boolean) => {
      await axios.patch("/api/company-settings", {
        key: INVOICING_ENABLED_KEY,
        value: enabled,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["company-settings", "key", INVOICING_ENABLED_KEY],
      });
    },
  });
}

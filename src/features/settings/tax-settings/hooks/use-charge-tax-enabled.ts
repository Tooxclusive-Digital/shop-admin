import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";

// Must match the backend's seeded setting key
// (src/domains/company-settings/settings/checkout.ts).
const CHARGE_TAX_KEY = "checkout.charge_tax";

/**
 * Off by default. Having a tax rate configured is not the same as
 * wanting it charged online: a merchant may be VAT registered and
 * charging at the till while deliberately not charging on the
 * storefront, or may have set a rate up for quotes and invoices only.
 *
 * getSetting returns null for a company with no seeded row, and null
 * reads as off — so no existing merchant starts charging their
 * customers more without turning this on themselves.
 */
export function useGetChargeTaxEnabled(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["company-settings", "key", CHARGE_TAX_KEY],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<boolean> => {
      const res = await axios.get("/api/company-settings/key", {
        params: { key: CHARGE_TAX_KEY },
      });
      return (res.data.data ?? res.data)?.value === true;
    },
  });
}

export function useSetChargeTaxEnabled(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (enabled: boolean) => {
      await axios.patch("/api/company-settings", {
        key: CHARGE_TAX_KEY,
        value: enabled,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["company-settings", "key", CHARGE_TAX_KEY],
      });
    },
  });
}

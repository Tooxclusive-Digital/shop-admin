import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";

// Must match backend's REQUIRE_MERCHANT_APPROVAL_SETTING_KEY
// (src/domains/booking/services/appointments.service.ts).
const REQUIRE_MERCHANT_APPROVAL_KEY = "booking.require_merchant_approval";

/**
 * Off by default — a storefront booking auto-confirms as soon as it
 * passes availability, same as today. Turning this on makes every new
 * storefront booking a pending request the merchant must accept or
 * decline before the guest is asked to pay.
 */
export function useGetMerchantApprovalEnabled(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["company-settings", "key", REQUIRE_MERCHANT_APPROVAL_KEY],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<boolean> => {
      const res = await axios.get("/api/company-settings/key", {
        params: { key: REQUIRE_MERCHANT_APPROVAL_KEY },
      });
      return (res.data.data ?? res.data)?.value === true;
    },
  });
}

export function useSetMerchantApprovalEnabled(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (enabled: boolean) => {
      await axios.patch("/api/company-settings", {
        key: REQUIRE_MERCHANT_APPROVAL_KEY,
        value: enabled,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["company-settings", "key", REQUIRE_MERCHANT_APPROVAL_KEY],
      });
    },
  });
}

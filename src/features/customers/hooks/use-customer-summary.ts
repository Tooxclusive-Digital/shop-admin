import { useQuery } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import type { Session } from "next-auth";
import type { CustomerSummary } from "../types/admin-customer.type";

/**
 * Everything the customer page shows beyond the customer's details, in one
 * request. Keyed under "customers", like the detail, so saving the
 * customer refreshes it too.
 */
export function useCustomerSummary(
  customerId: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["customers", "summary", customerId],
    enabled: !!customerId && !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<CustomerSummary> => {
      const res = await axios.get(`/api/admin/customers/${customerId}/summary`);
      return res.data.data as CustomerSummary;
    },
  });
}

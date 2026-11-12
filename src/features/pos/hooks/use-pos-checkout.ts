"use client";

import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { POSCheckoutPayload } from "../types/pos.type";

export function usePOSCheckout() {
  return useCreateMutation<POSCheckoutPayload>({
    endpoint: "/api/orders/pos-checkout",
    successMessage: "Order placed",
    refetchKey: [
      { key: "orders", params: undefined },
      // Store credit spent at the till.
      { key: "customers", params: undefined },
    ],
  });
}

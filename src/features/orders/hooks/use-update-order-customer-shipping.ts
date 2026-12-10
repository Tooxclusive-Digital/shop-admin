// features/orders/hooks/use-update-order-customer-shipping.ts

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import type { AxiosInstance, AxiosError } from "axios";
import type { Session } from "next-auth";
import { toast } from "sonner";
import {
  orderEditError,
  paidEditQuery,
  type PaidEditFlags,
} from "../lib/below-paid";

export type UpdateOrderCustomerShippingInput = {
  orderId: string;

  customerId?: string;

  createCustomer?: {
    email: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
  };

  // customer_addresses.id
  shippingAddressId?: string;

  // optional (fallback handled by backend)
  billingAddressId?: string | null;

  // shipping_rates.id
  shippingRateId?: string | null;
};

export function useUpdateOrderCustomerShipping(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateOrderCustomerShippingInput) => {
      const { orderId, ...body } = payload;

      const res = await axios.patch(
        `/api/orders/${orderId}/customer-shipping`,
        body,
      );

      return res.data.data;
    },

    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      // The invoice bills the order's customer.
      qc.invalidateQueries({ queryKey: ["billing", "invoices"] });
    },

    onError: (err) => {
      toast.error(getApiErrorMessage(err));
      throw new Error(getApiErrorMessage(err));
    },
  });
}

export function useUpdateShippingFee(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      amount,
      ...flags
    }: {
      orderId: string;
      amount: number;
    } & PaidEditFlags) => {
      try {
        const res = await axios.patch(
          `/api/orders/${orderId}/shipping-fee${paidEditQuery(flags)}`,
          { amount },
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["customers", "store-credit"] });
    },
  });
}

export type SetOrderDeliveryInput = {
  orderId: string;
  type: "shipping" | "pickup" | "in_store";
  methodLabel?: string | null;
  pickupLocationId?: string | null;
  /** Shipping only; left out keeps the order's current fee. */
  fee?: number;
} & PaidEditFlags;

export function useSetOrderDelivery(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      keepExtraAsCredit,
      acceptOwing,
      ...body
    }: SetOrderDeliveryInput) => {
      try {
        const res = await axios.patch(
          `/api/orders/${orderId}/delivery${paidEditQuery({ keepExtraAsCredit, acceptOwing })}`,
          body,
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["customers", "store-credit"] });
    },
  });
}

/**
 * The sales channel of a hand-entered order. Website orders and till sales
 * keep theirs (the backend refuses them).
 */
export function useSetOrderChannel(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      channel,
    }: {
      orderId: string;
      channel: string;
    }) => {
      try {
        const res = await axios.patch(`/api/orders/${orderId}/channel`, {
          channel,
        });
        return res.data.data;
      } catch (err) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const e = err as AxiosError<any>;
        throw new Error(
          e.response?.data?.error?.message ??
            e.response?.data?.message ??
            e.message,
        );
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useUpdateOrderOriginLocation(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      locationId,
    }: {
      orderId: string;
      locationId: string;
    }) => {
      try {
        const res = await axios.patch(
          `/api/orders/${orderId}/origin-location`,
          { locationId },
        );
        return res.data.data;
      } catch (err) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const e = err as AxiosError<any>;
        throw new Error(
          e.response?.data?.error?.message ??
            e.response?.data?.message ??
            e.message,
        );
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

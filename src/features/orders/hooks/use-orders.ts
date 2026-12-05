/* eslint-disable @typescript-eslint/no-explicit-any */
import { keepAsCredit, orderEditError, paidEditQuery } from "../lib/below-paid";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosError, AxiosInstance } from "axios";
import type {
  ListOrdersParams,
  Order,
  OrderWithItems,
} from "../types/order.type";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

type ApiError = {
  status: "error";
  error?: { message?: string };
  message?: string;
};

export function useGetOrders(
  session: Session | null,
  axios: AxiosInstance,
  params: ListOrdersParams,
) {
  return useQuery({
    queryKey: ["orders", params],
    enabled: !!session?.backendTokens?.accessToken && !!params.storeId,
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<{
      rows: Order[];
      count: number;
      limit: number;
      offset: number;
      storeId: string | null;
    }> => {
      const res = await axios.get("/api/orders", { params });
      return res.data.data;
    },
  });
}

export function useGetOrder(
  session: Session | null,
  axios: AxiosInstance,
  id?: string,
) {
  return useQuery({
    queryKey: ["orders", id],
    enabled: !!session?.backendTokens?.accessToken && !!id,
    queryFn: async (): Promise<OrderWithItems> => {
      const res = await axios.get(`/api/orders/${id}`);
      return res.data.data;
    },
  });
}

/** What the order page may offer: dispatch, direct fulfilment or both, and
 *  whether the origin has the stock now. Under ["orders", id] so every
 *  order mutation's invalidation refreshes it. */
export type FulfilmentOptions = {
  usesDispatch: boolean;
  directAllowed: boolean;
  stockAtOrigin: boolean | null;
  reason: string | null;
};

export function useFulfilmentOptions(
  session: Session | null,
  axios: AxiosInstance,
  id: string | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["orders", id, "fulfilment-options"],
    enabled: enabled && !!session?.backendTokens?.accessToken && !!id,
    queryFn: async (): Promise<FulfilmentOptions> => {
      const res = await axios.get(`/api/orders/${id}/fulfilment-options`);
      return res.data.data ?? res.data;
    },
  });
}

export function usePayOrder(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.post(`/api/orders/${id}/pay`);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useFulfillOrder(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      try {
        const res = await axios.post(`/api/orders/${id}/fulfill`);
        return res.data.data;
      } catch (err) {
        const e = err as AxiosError<any>;
        const msg =
          e.response?.data?.error?.message ??
          e.response?.data?.message ??
          e.message;
        throw new Error(msg); // 👈 throw here, not in onError
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useSyncZohoOrder(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.post(`/api/orders/${id}/sync-zoho`);
      return res.data.data;
    },
    onSuccess: (_data, id) => {
      // refresh order list + single order
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["orders", id] });
    },
    onError: (err) => {
      const e = err as AxiosError<ApiError>;
      const msg =
        e.response?.data?.error?.message ??
        e.response?.data?.message ??
        e.message;

      throw new Error(msg);
    },
  });
}

export function useConvertToLayBuy(
  session: Session | null,
  axios: AxiosInstance,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderId: string) =>
      axios.patch(`/api/orders/${orderId}/lay-buy`).then((res) => res.data),
    onSuccess: (_, orderId) => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success("Order converted to lay-buy");
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.error?.message ?? "Failed to convert to lay-buy",
      );
    },
  });
}

export function useRequestDispatch(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      storeId,
      note,
    }: {
      id: string;
      storeId: string;
      note?: string;
    }) => {
      try {
        const res = await axios.post(`/api/orders/${id}/request-dispatch`, {
          storeId,
          note,
        });
        return res.data.data;
      } catch (err) {
        const e = err as AxiosError<any>;
        const msg =
          e.response?.data?.error?.message ??
          e.response?.data?.message ??
          e.message;
        throw new Error(msg);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export type HoldStockResult = {
  held: boolean;
  shortfalls: { variantId: string; quantity: number; name: string | null }[];
};

/** Holds a Payment First order's stock at its location. */
export function useHoldOrderStock(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<HoldStockResult> => {
      try {
        const res = await axios.post(`/api/orders/${id}/hold-stock`);
        return res.data.data;
      } catch (err) {
        const e = err as AxiosError<any>;
        throw new Error(
          e.response?.data?.error?.message ??
            e.response?.data?.message ??
            e.message,
        );
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["inventory"] });
    },
  });
}

/** Lets go of a Payment First order's held stock. */
export function useReleaseOrderStock(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      try {
        const res = await axios.post(`/api/orders/${id}/release-stock`);
        return res.data.data;
      } catch (err) {
        const e = err as AxiosError<any>;
        throw new Error(
          e.response?.data?.error?.message ??
            e.response?.data?.message ??
            e.message,
        );
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["inventory"] });
    },
  });
}

export function useConfirmDispatch(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      storeId,
      note,
    }: {
      id: string;
      storeId: string;
      note?: string;
    }) => {
      try {
        const res = await axios.post(`/api/orders/${id}/confirm-dispatch`, {
          storeId,
          note,
        });
        return res.data.data;
      } catch (err) {
        const e = err as AxiosError<any>;
        const msg =
          e.response?.data?.error?.message ??
          e.response?.data?.message ??
          e.message;
        throw new Error(msg);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useCancelDispatch(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, note }: { id: string; note?: string }) => {
      try {
        const res = await axios.post(`/api/orders/${id}/cancel-dispatch`, {
          note,
        });
        return res.data.data;
      } catch (err) {
        const e = err as AxiosError<any>;
        const msg =
          e.response?.data?.error?.message ??
          e.response?.data?.message ??
          e.message;
        throw new Error(msg);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useAddOrderItem(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      variantId,
      quantity,
      name,
    }: {
      orderId: string;
      variantId: string;
      quantity: number;
      name?: string;
    }) => {
      try {
        const res = await axios.post(`/api/orders/manual/items`, {
          orderId,
          variantId,
          quantity,
          name,
        });
        return res.data.data;
      } catch (err) {
        const e = err as AxiosError<any>;
        const msg =
          e.response?.data?.error?.message ??
          e.response?.data?.message ??
          e.message;
        throw new Error(msg);
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useUpdateOrderItemQty(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      itemId,
      quantity,
      keepExtraAsCredit,
      acceptOwing,
    }: {
      orderId: string;
      itemId: string;
      quantity: number;
      /** Keep what's been paid beyond the new total as store credit. */
      keepExtraAsCredit?: boolean;
      /** A paid order may go back to awaiting payment for what it adds. */
      acceptOwing?: boolean;
    }) => {
      try {
        const res = await axios.patch(
          `/api/orders/${orderId}/items/${itemId}${paidEditQuery({ keepExtraAsCredit, acceptOwing })}`,
          { quantity },
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["customers", "store-credit"] });
    },
  });
}

export function useRemoveOrderItem(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      itemId,
      keepExtraAsCredit,
    }: {
      orderId: string;
      itemId: string;
      keepExtraAsCredit?: boolean;
    }) => {
      try {
        const res = await axios.delete(
          `/api/orders/${orderId}/items/${itemId}${keepAsCredit(keepExtraAsCredit)}`,
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["customers", "store-credit"] });
    },
  });
}

export function useAddOrderCustomItem(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      name,
      unitPrice,
      quantity,
      note,
      acceptOwing,
    }: {
      orderId: string;
      name: string;
      unitPrice: number;
      quantity?: number;
      note?: string | null;
      /** A paid order may go back to awaiting payment for what it adds. */
      acceptOwing?: boolean;
    }) => {
      try {
        const res = await axios.post(
          `/api/orders/${orderId}/custom-items${paidEditQuery({ acceptOwing })}`,
          { name, unitPrice, quantity, note },
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useUpdateOrderCustomItem(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      itemId,
      name,
      unitPrice,
      quantity,
      note,
      keepExtraAsCredit,
      acceptOwing,
    }: {
      orderId: string;
      itemId: string;
      keepExtraAsCredit?: boolean;
      /** A paid order may go back to awaiting payment for what it adds. */
      acceptOwing?: boolean;
      name?: string;
      unitPrice?: number;
      quantity?: number;
      note?: string | null;
    }) => {
      try {
        const res = await axios.patch(
          `/api/orders/${orderId}/custom-items/${itemId}${paidEditQuery({ keepExtraAsCredit, acceptOwing })}`,
          { name, unitPrice, quantity, note },
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["customers", "store-credit"] });
    },
  });
}

export function useRemoveOrderCustomItem(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      itemId,
      keepExtraAsCredit,
    }: {
      orderId: string;
      itemId: string;
      keepExtraAsCredit?: boolean;
    }) => {
      try {
        const res = await axios.delete(
          `/api/orders/${orderId}/custom-items/${itemId}${keepAsCredit(keepExtraAsCredit)}`,
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["customers", "store-credit"] });
    },
  });
}

export function useCancelOrderWithRefund(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      forceRefund,
      refundNote,
    }: {
      orderId: string;
      forceRefund?: boolean;
      refundNote?: string;
    }) => {
      try {
        const res = await axios.post(`/api/orders/${orderId}/cancel`, {
          forceRefund,
          refundNote,
        });
        return res.data.data;
      } catch (err) {
        const e = err as AxiosError<any>;
        console.error("Cancel order error", e.response?.data?.error?.message);
        const msg = e.response?.data?.error?.message;
        throw new Error(msg);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => {
      const e = err as AxiosError<any>;
      const msg =
        e.response?.data?.error?.message ??
        e.response?.data?.message ??
        e.message;
      toast.error(msg);
    },
  });
}

// Placeholder ahead of the full Returns/Exchanges feature — whole-order
// only, tags the order as refunded and returns stock to inventory.
export function useRefundFulfilledOrder(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      note,
    }: {
      orderId: string;
      note?: string;
    }) => {
      try {
        const res = await axios.post(`/api/orders/${orderId}/refund`, {
          note,
        });
        return res.data.data;
      } catch (err) {
        const e = err as AxiosError<any>;
        console.error("Refund order error", e.response?.data?.error?.message);
        const msg = e.response?.data?.error?.message;
        throw new Error(msg);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => {
      const e = err as AxiosError<any>;
      const msg =
        e.response?.data?.error?.message ??
        e.response?.data?.message ??
        e.message;
      toast.error(msg);
    },
  });
}

export function useDeleteManualOrder(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async (orderId: string) => {
      try {
        const res = await axios.delete(`/api/orders/manual/${orderId}`);
        return res.data.data;
      } catch (err) {
        const e = err as AxiosError<any>;
        const msg =
          e.response?.data?.error?.message ??
          e.response?.data?.message ??
          e.message;
        throw new Error(msg);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      router.push("/sales/orders");
    },
  });
}

export function useApplyDiscount(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      type,
      value,
      keepExtraAsCredit,
    }: {
      orderId: string;
      type: "flat" | "percent";
      value: number;
      keepExtraAsCredit?: boolean;
    }) => {
      try {
        const res = await axios.post(
          `/api/orders/${orderId}/discount${keepAsCredit(keepExtraAsCredit)}`,
          {
            type,
            value,
          },
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["customers", "store-credit"] });
    },
  });
}

export function useRemoveDiscount(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: string) => {
      try {
        const res = await axios.delete(`/api/orders/${orderId}/discount`);
        return res.data.data;
      } catch (err) {
        const e = err as AxiosError<any>;
        const msg =
          e.response?.data?.error?.message ??
          e.response?.data?.message ??
          e.message;
        throw new Error(msg);
      }
    },
    onSuccess: (_, orderId) => {
      qc.invalidateQueries({ queryKey: ["orders", orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useUpdateOrderItem(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      itemId,
      quantity,
      unitPrice,
    }: {
      orderId: string;
      itemId: string;
      quantity?: number;
      unitPrice?: number;
    }) => {
      try {
        const res = await axios.patch(
          `/api/orders/${orderId}/items/${itemId}`,
          { quantity, unitPrice },
        );
        return res.data.data;
      } catch (err) {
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

export function useRecordOrderPayment(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      orderId: string;
      amount: number;
      method:
        | "bank_transfer"
        | "cash"
        | "pos"
        | "card_manual"
        | "other"
        | "store_credit";
      reference?: string;
      note?: string;
      /** Keep anything paid beyond the balance as store credit. */
      creditExtra?: boolean;
      /** The bank account it went into. */
      bankAccountId?: string | null;
    }) => {
      try {
        const res = await axios.post(
          `/api/orders/${vars.orderId}/record-payment`,
          {
            amount: vars.amount,
            method: vars.method,
            reference: vars.reference,
            note: vars.note,
            creditExtra: vars.creditExtra,
            bankAccountId: vars.bankAccountId ?? undefined,
          },
        );
        return res.data.data;
      } catch (err) {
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
      qc.invalidateQueries({ queryKey: ["billing", "payments", "list"] });
      // Store credit spent or kept from the payment.
      qc.invalidateQueries({ queryKey: ["customers", "store-credit"] });
    },
  });
}

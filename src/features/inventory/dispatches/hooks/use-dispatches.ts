/* eslint-disable @typescript-eslint/no-explicit-any */
// features/inventory/dispatches/hooks/use-dispatches.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import type { Session } from "next-auth";

export type DispatchStatus = "pending" | "dispatched" | "cancelled";

export type DispatchListItem = {
  id: string;
  orderId: string;
  storeId: string;
  status: DispatchStatus;
  requestedByUserId: string | null;
  confirmedByUserId: string | null;
  note: string | null;
  dispatchedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  // joined
  orderNumber: string | null;
  orderStatus: string | null;
  customerId?: string | null;
  customerName: string | null;
  customerPhone?: string | null;
  currency: string | null;
  total: string | null;
  itemCount: number;
  originLocationName: string | null;
  shippingAddress: Record<string, any> | null;
};

export type DispatchItem = {
  id: string;
  name: string;
  sku: string | null;
  quantity: number;
  unitPrice: string | null;
  lineTotal: string | null;
  variantId: string | null;
  productId: string | null;
  isCustom: boolean;
};

export type DispatchDetail = Omit<DispatchListItem, "itemCount"> & {
  originInventoryLocationId: string | null;
  /** "warehouse" | "store" | …, for the route's icon. */
  originLocationType: string | null;
  items: DispatchItem[];
};

export type DispatchStockCheck = {
  ready: boolean;
  fulfillmentModel?: "stock_first" | "payment_first";
  items: {
    itemId: string;
    name: string;
    requested: number;
    sellable: number;
    shortfall: number;
    sufficient: boolean;
    availableElsewhere?: {
      locationId: string;
      locationName: string;
      sellable: number;
    }[];
  }[];
};

export function useListDispatches(
  storeId: string | null,
  status: DispatchStatus | undefined,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["inventory", "dispatches", storeId, status],
    enabled: !!storeId && !!session?.backendTokens?.accessToken,
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<DispatchListItem[]> => {
      const res = await axios.get(`/api/orders/dispatches`, {
        params: { storeId, status },
      });
      return res.data.data;
    },
  });
}

export function useGetDispatch(
  orderId: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["inventory", "dispatch", orderId],
    enabled: !!orderId && !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<DispatchDetail> => {
      const res = await axios.get(`/api/orders/${orderId}/dispatch`);
      return res.data.data;
    },
  });
}

/** Whether the origin can cover the order: the order page's stock check,
 *  open to whoever can see dispatches. Only asked while it's pending. */
export function useDispatchStockCheck(
  orderId: string | null,
  enabled: boolean,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["inventory", "dispatch", orderId, "stock-check"],
    enabled: enabled && !!orderId && !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<DispatchStockCheck> => {
      const res = await axios.get(
        `/api/orders/${orderId}/dispatch/stock-check`,
      );
      return res.data.data;
    },
  });
}

export function useConfirmDispatch(axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      storeId,
      note,
    }: {
      orderId: string;
      storeId: string;
      note?: string;
    }) => {
      const res = await axios.post(`/api/orders/${orderId}/confirm-dispatch`, {
        storeId,
        note,
      });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", "dispatches"] });
      qc.invalidateQueries({ queryKey: ["inventory", "dispatch"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useCancelDispatch(axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      note,
    }: {
      orderId: string;
      note?: string;
    }) => {
      const res = await axios.post(`/api/orders/${orderId}/cancel-dispatch`, {
        note,
      });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", "dispatches"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useRequestDispatch(axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      storeId,
      note,
    }: {
      orderId: string;
      storeId: string;
      note?: string;
    }) => {
      const res = await axios.post(`/api/orders/${orderId}/request-dispatch`, {
        storeId,
        note,
      });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", "dispatches"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

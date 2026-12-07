/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosError, AxiosInstance } from "axios";
import { toast } from "sonner";
import type {
  ProcessReturnInput,
  RequestReturnInput,
  Return,
  Refund,
} from "../types/return.type";

// Same error-extraction convention as use-orders.ts — a plain
// AxiosError<any> read, throw new Error(msg), toast in onError for
// destructive/important actions.
function extractErrorMessage(err: unknown): string {
  const e = err as AxiosError<any>;
  return (
    e.response?.data?.error?.message ??
    e.response?.data?.message ??
    e.message
  );
}

export function useGetReturns(
  session: Session | null,
  axios: AxiosInstance,
  orderId?: string,
) {
  return useQuery({
    queryKey: ["orders", orderId, "returns"],
    enabled: !!session?.backendTokens?.accessToken && !!orderId,
    queryFn: async (): Promise<Return[]> => {
      const res = await axios.get(`/api/orders/${orderId}/returns`);
      return res.data.data;
    },
  });
}

export function useGetReturn(
  session: Session | null,
  axios: AxiosInstance,
  returnId?: string,
) {
  return useQuery({
    queryKey: ["returns", returnId],
    enabled: !!session?.backendTokens?.accessToken && !!returnId,
    queryFn: async (): Promise<Return> => {
      const res = await axios.get(`/api/orders/returns/${returnId}`);
      return res.data.data;
    },
  });
}

export function useGetOrderRefunds(
  session: Session | null,
  axios: AxiosInstance,
  orderId?: string,
) {
  return useQuery({
    queryKey: ["orders", orderId, "refunds"],
    enabled: !!session?.backendTokens?.accessToken && !!orderId,
    queryFn: async (): Promise<Refund[]> => {
      const res = await axios.get(`/api/orders/${orderId}/refunds`);
      return res.data.data;
    },
  });
}

export function useRequestReturn(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      input,
    }: {
      orderId: string;
      input: RequestReturnInput;
    }) => {
      try {
        const res = await axios.post(
          `/api/orders/${orderId}/returns`,
          input,
        );
        return res.data.data as { return: Return; items: unknown[] };
      } catch (err) {
        throw new Error(extractErrorMessage(err));
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId, "returns"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
    },
  });
}

export function useProcessReturn(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      returnId,
      orderId,
      input,
    }: {
      returnId: string;
      // Kept alongside returnId purely for cache invalidation below — the
      // process-return endpoint itself is only keyed by returnId.
      orderId: string;
      input: ProcessReturnInput;
    }) => {
      try {
        const res = await axios.post(
          `/api/orders/returns/${returnId}/process`,
          input,
        );
        return res.data.data as {
          return: Return;
          refund: { refund: Refund } | null;
          exchangeOrder: { id: string; orderNumber: string } | null;
        };
      } catch (err) {
        throw new Error(extractErrorMessage(err));
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId, "returns"] });
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId, "refunds"] });
      qc.invalidateQueries({ queryKey: ["returns", vars.returnId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
    },
  });
}

export function useDeclineReturn(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      returnId,
      orderId,
      note,
    }: {
      returnId: string;
      orderId: string;
      note?: string;
    }) => {
      try {
        const res = await axios.post(
          `/api/orders/returns/${returnId}/decline`,
          { note },
        );
        return res.data.data;
      } catch (err) {
        throw new Error(extractErrorMessage(err));
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId, "returns"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
    },
  });
}

export function useCancelReturn(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      returnId,
      orderId,
      note,
    }: {
      returnId: string;
      orderId: string;
      note?: string;
    }) => {
      try {
        const res = await axios.post(
          `/api/orders/returns/${returnId}/cancel`,
          { note },
        );
        return res.data.data;
      } catch (err) {
        throw new Error(extractErrorMessage(err));
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId, "returns"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err));
    },
  });
}

/** A location's stock of the replacements picked for an exchange. */
export type ExchangeStockLocation = {
  id: string;
  name: string;
  /** The original order's location. */
  isOrderLocation: boolean;
  /** Has every replacement in the quantity picked. */
  enough: boolean;
  /** How many it has (the least, with several replacements). */
  units: number;
};

/** Where the picked replacements are in stock, before confirming. */
export function useExchangeStock(
  returnId: string | undefined,
  items: { variantId: string; quantity: number }[],
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["returns", returnId, "exchange-stock", items],
    enabled:
      !!session?.backendTokens?.accessToken && !!returnId && items.length > 0,
    queryFn: async () => {
      const res = await axios.post(
        `/api/orders/returns/${returnId}/exchange-stock`,
        { items },
      );
      return res.data.data as {
        orderLocationId: string | null;
        locations: ExchangeStockLocation[];
      };
    },
  });
}

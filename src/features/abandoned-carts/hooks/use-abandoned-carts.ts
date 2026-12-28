"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosError, AxiosInstance } from "axios";
import type {
  AbandonedCart,
  AbandonedCartDetail,
  ListAbandonedCartsParams,
} from "../types/abandoned-cart.type";
import { toast } from "sonner";

function toQueryString(params: Record<string, unknown>): string {
  const q = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return q ? `?${q}` : "";
}

export function useGetAbandonedCarts(
  params: ListAbandonedCartsParams,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["abandoned-carts", params],
    enabled: !!session?.backendTokens?.accessToken,
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<AbandonedCart[]> => {
      const res = await axios.get(
        `/api/admin/abandoned-carts${toQueryString(params)}`,
      );
      return res.data.data as AbandonedCart[];
    },
  });
}

export function useGetAbandonedCartDetail(
  id: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["abandoned-carts", "detail", id],
    enabled: !!session?.backendTokens?.accessToken && !!id,
    queryFn: async (): Promise<AbandonedCartDetail> => {
      const res = await axios.get(`/api/admin/abandoned-carts/${id}`);
      return res.data.data as AbandonedCartDetail;
    },
  });
}

export function useSendCartRecovery(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (cartId: string) => {
      const res = await axios.post(
        `/api/admin/abandoned-carts/${cartId}/send-recovery`,
      );
      return res.data.data;
    },
    onSuccess: (_, cartId) => {
      qc.invalidateQueries({ queryKey: ["abandoned-carts"] });
      qc.invalidateQueries({ queryKey: ["abandoned-carts", "detail", cartId] });
    },
    onError: (err: AxiosError<{ error?: { message?: string } }>) => {
      toast.error(
        err.response?.data?.error?.message ?? "Failed to send recovery email",
      );
    },
  });
}

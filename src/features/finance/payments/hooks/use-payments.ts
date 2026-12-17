/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type { Payment, ListPaymentsParams } from "../types/payment.type";

export type PaymentEvidence = {
  id: string;
  companyId: string;
  paymentId: string;
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes?: number | null;
  uploadedByUserId?: string | null;
  note?: string | null;
  createdAt?: string;
};

export type PendingOrderPaymentReviewItem = {
  paymentId: string;
  orderId: string | null;
  amountMinor: number;
  currency: string;
  method: string;
  status: string;
  reference?: string | null;
  createdAt?: string;
  orderNumber?: string | null;
  orderStatus?: string | null;
};

export type FinalizePendingOrderBankTransferInput = {
  paymentId: string;
  reference?: string | null;
  evidenceRequired?: boolean;
  // Client-side only, used to invalidate the order's own cache entry after
  // confirming — not sent to the backend (which only needs paymentId).
  orderId?: string | null;
};

export function useGetPayments(
  params: ListPaymentsParams,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: [
      "billing",
      "payments",
      "list",
      params.invoiceId ?? "all",
      params.orderId ?? "all",
      params.limit ?? 50,
      params.offset ?? 0,
      params.storeId ?? "all",
    ],
    enabled: !!session?.backendTokens?.accessToken,
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<Payment[]> => {
      const res = await axios.get("/api/payments", { params });
      return res.data.data;
    },
  });
}

/**
 * One page of payments plus the total, for the Payments Received table.
 * Keyed under ["billing", "payments", "list"] so recording or confirming a
 * payment refreshes it too.
 */
export function useGetPaymentsPage(
  params: ListPaymentsParams,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: [
      "billing",
      "payments",
      "list",
      "page",
      params.storeId ?? "all",
      params.locationId ?? "all-locations",
      params.q ?? "",
      params.limit ?? 50,
      params.offset ?? 0,
    ],
    enabled: !!session?.backendTokens?.accessToken,
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<{ rows: Payment[]; count: number }> => {
      const res = await axios.get("/api/payments", {
        params: { ...params, withCount: true },
      });
      return res.data.data;
    },
  });
}

export function useGetPendingOrderPaymentsForReview(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["billing", "payments", "order-bank-transfer", "pending-review"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<PendingOrderPaymentReviewItem[]> => {
      const res = await axios.get(
        "/api/payments/admin/orders/bank-transfer/pending-review",
      );
      return res.data.data;
    },
  });
}

export function useGetPaymentEvidence(
  paymentId: string | undefined,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["billing", "payments", "evidence", paymentId ?? "none"],
    enabled: !!session?.backendTokens?.accessToken && !!paymentId,
    queryFn: async (): Promise<PaymentEvidence[]> => {
      const res = await axios.get(`/api/payments/${paymentId}/evidence`);
      return res.data.data;
    },
  });
}

export function useFinalizePendingOrderBankTransferPayment(
  session: Session | null,
  axios: AxiosInstance,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: FinalizePendingOrderBankTransferInput,
    ): Promise<any> => {
      const res = await axios.post(
        "/api/payments/admin/orders/bank-transfer/finalize",
        {
          paymentId: input.paymentId,
          reference: input.reference,
          evidenceRequired: input.evidenceRequired,
        },
      );
      return res.data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: [
          "billing",
          "payments",
          "order-bank-transfer",
          "pending-review",
        ],
      });

      queryClient.invalidateQueries({
        queryKey: ["billing", "payments", "evidence", variables.paymentId],
      });

      queryClient.invalidateQueries({
        queryKey: ["billing", "payments", "list"],
      });

      // ✅ Confirming payment can change the order's status (e.g.
      // pending_payment -> paid), so the order detail view needs refreshing
      // too, not just the payments list.
      if (variables.orderId) {
        queryClient.invalidateQueries({
          queryKey: ["orders", variables.orderId],
        });
      }
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

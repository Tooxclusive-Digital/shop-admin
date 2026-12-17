/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMutation } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import { toast } from "sonner";

type ReceiptPdfResponse = { pdfUrl: string; storageKey?: string };

export function useGeneratePaymentReceiptPdf(axios: AxiosInstance) {
  return useOpenReceiptPdf(
    axios,
    (paymentId) => `/api/payments/admin/${paymentId}/receipt/pdf`,
    "Receipt",
  );
}

/** The sale's receipt without prices, to go in with a present. */
export function useGenerateGiftReceiptPdf(axios: AxiosInstance) {
  return useOpenReceiptPdf(
    axios,
    (paymentId) => `/api/payments/admin/${paymentId}/receipt/gift/pdf`,
    "Gift receipt",
  );
}

/** As above, for an order: no need to pick one of its payments. */
export function useGenerateOrderGiftReceiptPdf(axios: AxiosInstance) {
  return useOpenReceiptPdf(
    axios,
    (orderId) => `/api/payments/admin/order/${orderId}/receipt/gift/pdf`,
    "Gift receipt",
  );
}

function useOpenReceiptPdf(
  axios: AxiosInstance,
  path: (id: string) => string,
  label: string,
) {
  return useMutation({
    mutationFn: async (id: string): Promise<ReceiptPdfResponse> => {
      const res = await axios.post(path(id));

      const payload = res.data as any;
      const data: ReceiptPdfResponse | undefined = payload?.pdfUrl
        ? payload
        : payload?.data;

      if (!data?.pdfUrl) {
        throw new Error("Receipt PDF URL missing from response");
      }

      return data;
    },

    onSuccess: ({ pdfUrl }) => {
      window.open(pdfUrl, "_blank", "noopener,noreferrer");
      toast.success(`${label} opened in new tab`);
    },

    onError: (error: any) => {
      const message =
        error?.response?.data?.message ??
        error?.message ??
        `Failed to open ${label.toLowerCase()}`;
      toast.error(message);
    },
  });
}

type SendReceiptEmailResponse = { toEmail: string };

export function useSendPaymentReceiptEmail(axios: AxiosInstance) {
  return useMutation({
    mutationFn: async (
      paymentId: string,
    ): Promise<SendReceiptEmailResponse> => {
      const res = await axios.post(
        `/api/payments/admin/${paymentId}/receipt/email`,
      );

      const payload = res.data as any;
      const data: SendReceiptEmailResponse | undefined = payload?.toEmail
        ? payload
        : payload?.data;

      if (!data?.toEmail) {
        throw new Error("Receipt email response missing recipient");
      }

      return data;
    },

    onSuccess: ({ toEmail }) => {
      toast.success(`Receipt emailed to ${toEmail}`);
    },

    onError: (error: any) => {
      const message =
        error?.response?.data?.message ??
        error?.message ??
        "Failed to email payment receipt";
      toast.error(message);
    },
  });
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export type PaymentLinkPayment = {
  id: string;
  companyId: string;
  storeId: string | null;
  method: "gateway" | "bank_transfer" | "cash" | "whatsapp";
  status: "pending" | "succeeded" | "reversed";
  currency: string;
  amountMinor: number;
  reference: string | null;
  provider: string | null;
  providerRef: string | null;
  receivedAt: string | null;
  confirmedAt: string | null;
  meta: Record<string, unknown> | null;
  createdAt: string;
};

export function usePaymentLinkPayments(linkId: string | null) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  const list = useQuery({
    queryKey: ["payment-link-payments", linkId],
    queryFn: async () => {
      const res = await axios.get(`/api/payment-links/${linkId}/payments`);
      return (res.data.data ?? res.data) as PaymentLinkPayment[];
    },
    enabled: !!linkId,
  });

  const finalizeBankTransfer = useMutation({
    mutationFn: async (paymentId: string) => {
      const res = await axios.post("/api/payment-links/bank-transfer/finalize", {
        paymentId,
      });
      return res.data.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payment-link-payments", linkId] });
      qc.invalidateQueries({ queryKey: ["payment-links"] });
    },
  });

  return { list, finalizeBankTransfer };
}

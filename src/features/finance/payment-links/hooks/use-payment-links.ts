"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

export type PaymentLink = {
  id: string;
  companyId: string;
  storeId: string;
  token: string;
  reference: string;
  title: string;
  description?: string | null;
  currency: string;
  amountMinor: number;
  status: "active" | "inactive";
  maxUses?: number | null;
  usedCount: number;
  expiresAt?: string | null;
  createdAt: string;
  /** Resolved against this store's own domain — null if the store has no
   * domain configured yet. Never reconstruct this from a global env var:
   * every store has its own domain, so there's no single base URL that's
   * correct for all of them. */
  payUrl: string | null;
};

export type CreatePaymentLinkPayload = {
  storeId: string;
  title: string;
  description?: string;
  currency: string;
  amountMinor: number;
  maxUses?: number;
  expiresAt?: string;
};

export function usePaymentLinks() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const qc = useQueryClient();

  const list = useQuery({
    queryKey: ["payment-links", activeStoreId],
    queryFn: async () => {
      const res = await axios.get("/api/payment-links", {
        params: { storeId: activeStoreId },
      });
      return (res.data.data ?? res.data) as PaymentLink[];
    },
    enabled: !!activeStoreId,
  });

  const create = useMutation({
    mutationFn: async (dto: CreatePaymentLinkPayload) => {
      const res = await axios.post("/api/payment-links", dto);
      return (res.data.data ?? res.data) as PaymentLink;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payment-links"] }),
  });

  const deactivate = useMutation({
    mutationFn: async (id: string) => {
      await axios.patch(`/api/payment-links/${id}`, { status: "inactive" });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payment-links"] }),
  });

  const activate = useMutation({
    mutationFn: async (id: string) => {
      await axios.patch(`/api/payment-links/${id}`, { status: "active" });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payment-links"] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`/api/payment-links/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payment-links"] }),
  });

  return { list, create, deactivate, activate, remove };
}

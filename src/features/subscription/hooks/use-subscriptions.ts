// features/subscriptions/hooks/use-subscriptions.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type {
  AutoRenewStatus,
  BillingCycle,
  CompanySubscription,
  CreditBundle,
  CreditTopupRequest,
  InitiateTopupResponse,
  SubscriptionInvoice,
  SubscriptionPlan,
} from "../types/subscriptions.types";

// ── Plans ─────────────────────────────────────────────────────
export function useGetPlans(session: Session | null, axios: AxiosInstance) {
  return useQuery({
    queryKey: ["subscriptions", "plans"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<SubscriptionPlan[]> => {
      const res = await axios.get("/api/subscriptions/plans");
      return res.data.data;
    },
  });
}

// ── Current subscription ──────────────────────────────────────
export function useGetMySubscription(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["subscriptions", "me"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<CompanySubscription | null> => {
      const res = await axios.get("/api/subscriptions/me");
      return res.data.data ?? null;
    },
  });
}

// ── Cancel subscription ───────────────────────────────────────
export function useCancelSubscription(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (reason?: string): Promise<void> => {
      await axios.post("/api/subscriptions/cancel", { reason });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

// features/subscriptions/hooks/use-subscriptions.ts — add
export type BillingSummary = {
  subscription: CompanySubscription | null;
  plans: SubscriptionPlan[];
  topups: CreditTopupRequest[];
  invoices: SubscriptionInvoice[];
  /** Paystack auto-renewal can be chosen at checkout (the backend's
   *  switch). Absent from an older backend, which reads as off. */
  autoRenewAvailable?: boolean;
  autoRenewOn?: boolean;
  /** A card from an earlier card payment is saved, so Turn on can use it. */
  autoRenewCardOnFile?: boolean;
};

export function useGetBillingSummary(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["subscriptions", "billing-summary"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<BillingSummary> => {
      const res = await axios.get("/api/subscriptions/billing-summary");
      return res.data.data;
    },
  });
}

// ── Initiate plan subscription ────────────────────────────────
export function useInitiateSubscription(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useMutation({
    mutationFn: async (payload: {
      planId: string;
      billingCycle: BillingCycle;
      /** The auto-renew checkbox. Only sent when it was shown. */
      autoRenew?: boolean;
    }): Promise<{
      reference: string;
      authorizationUrl: string;
      accessCode: string;
      planName: string;
      amountNGN: number;
      billingCycle: string;
    }> => {
      const res = await axios.post("/api/subscriptions/initiate", payload);
      return res.data.data;
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

// ── Invoices ──────────────────────────────────────────────────
export function useGetInvoices(session: Session | null, axios: AxiosInstance) {
  return useQuery({
    queryKey: ["subscriptions", "invoices"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<SubscriptionInvoice[]> => {
      const res = await axios.get("/api/subscriptions/invoices");
      return res.data.data;
    },
  });
}

// ── Credit bundles ────────────────────────────────────────────
export function useGetCreditBundles(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["subscriptions", "credits", "bundles"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<CreditBundle[]> => {
      const res = await axios.get("/api/subscriptions/credits/bundles");
      return res.data.data;
    },
  });
}

// ── Initiate credit topup ─────────────────────────────────────
export function useInitiateTopup(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useMutation({
    mutationFn: async (credits: number): Promise<InitiateTopupResponse> => {
      const res = await axios.post("/api/subscriptions/credits/initiate", {
        credits,
      });
      return res.data.data;
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

// ── Verify topup ──────────────────────────────────────────────
export function useVerifyTopup(session: Session | null, axios: AxiosInstance) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (reference: string) => {
      const res = await axios.post("/api/subscriptions/credits/verify", {
        reference,
      });
      return res.data.data;
    },
    onSuccess: (summary) => {
      qc.invalidateQueries({ queryKey: ["credits"] });
      // Verify returns the fresh billing summary — write it straight into
      // the cache. billing-summary and "me" are separate cache entries, so
      // still invalidate "subscriptions" broadly to pick up "me" too.
      if (summary) {
        qc.setQueryData(["subscriptions", "billing-summary"], summary);
      }
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

// ── Topup history ─────────────────────────────────────────────
export function useGetTopupHistory(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["subscriptions", "credits", "history"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<CreditTopupRequest[]> => {
      const res = await axios.get("/api/subscriptions/credits/history");
      return res.data.data;
    },
  });
}

// features/subscriptions/hooks/use-subscriptions.ts — add
export function useVerifySubscription(
  session: Session | null,
  axios: AxiosInstance,
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (reference: string) => {
      const res = await axios.post("/api/subscriptions/verify", { reference });
      return res.data.data;
    },
    onSuccess: (summary) => {
      // Verify returns the fresh billing summary — write it straight into
      // the cache instead of refetching everything under "subscriptions".
      if (summary) {
        qc.setQueryData(["subscriptions", "billing-summary"], summary);
      }
      // billing-summary and "me" are separate cache entries — the plans
      // page reads "me" directly, so it wouldn't pick up the new plan
      // without this even though billing-summary was just updated above.
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

export function useRenewSubscription(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useMutation({
    mutationFn: async (): Promise<{
      authorizationUrl: string;
      reference: string;
    }> => {
      const res = await axios.post("/api/subscriptions/renew");
      return res.data.data;
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

// ── Paystack auto-renewal ─────────────────────────────────────
export function useAutoRenewStatus(
  session: Session | null,
  axios: AxiosInstance,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["subscriptions", "auto-renew"],
    enabled: enabled && !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<AutoRenewStatus> => {
      const res = await axios.get("/api/subscriptions/auto-renew");
      return res.data.data;
    },
  });
}

// Both return the fresh billing summary, written straight into the cache.
function useAutoRenewToggle(
  session: Session | null,
  axios: AxiosInstance,
  action: "on" | "off",
) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<BillingSummary> => {
      const res = await axios.post(`/api/subscriptions/auto-renew/${action}`);
      return res.data.data;
    },
    onSuccess: (summary) => {
      if (summary) {
        qc.setQueryData(["subscriptions", "billing-summary"], summary);
      }
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

export function useTurnAutoRenewOn(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useAutoRenewToggle(session, axios, "on");
}

export function useTurnAutoRenewOff(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useAutoRenewToggle(session, axios, "off");
}

// Paystack's page for replacing the card. Fetched on click, because the
// link expires after 24 hours.
export function usePaystackManageLink(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useMutation({
    mutationFn: async (): Promise<string> => {
      const res = await axios.post("/api/subscriptions/paystack/manage-link");
      return res.data.data.link;
    },
    onError: (err) => {
      throw new Error(getApiErrorMessage(err));
    },
  });
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";

const BASE = "/api/payments/admin/stores/stripe-connect";

export type StripeConnectStatus = {
  connected: boolean;
  accountId: string | null;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
  requirementsDue: string[];
  country: string | null;
  defaultCurrency: string | null;
  /** True once Stripe will actually accept charges. A merchant can finish
   * onboarding and still be restricted pending review, so this — not
   * `connected` — is what gates offering Stripe at checkout. */
  readyForCheckout: boolean;
};

export const stripeConnectQueryKey = (storeId: string | null) => [
  "payments",
  "stripe-connect",
  "status",
  storeId,
];

export function useStripeConnectStatus(
  storeId: string | null,
  axios: AxiosInstance,
  enabled: boolean,
) {
  return useQuery({
    queryKey: stripeConnectQueryKey(storeId),
    enabled: enabled && !!storeId,
    queryFn: async (): Promise<StripeConnectStatus> => {
      const res = await axios.get(`${BASE}/status`, { params: { storeId } });
      return (res.data?.data ?? res.data) as StripeConnectStatus;
    },
  });
}

/**
 * Starts (or resumes) Stripe's hosted onboarding and redirects the browser
 * to it.
 *
 * Safe to call repeatedly: the backend creates the connected account once
 * and reuses it, minting only a fresh link — account links are single-use
 * and expire, so a merchant who abandons halfway just gets a new one.
 */
export function useStartStripeOnboarding(axios: AxiosInstance) {
  return useMutation({
    mutationFn: async (storeId: string) => {
      const res = await axios.post(`${BASE}/onboarding-link`, { storeId });
      const url = (res.data?.data ?? res.data)?.url as string | undefined;
      if (!url) throw new Error("Missing onboarding URL from server");

      // A full navigation rather than a popup: Stripe's onboarding is a
      // multi-step flow that can involve document upload and its own
      // redirects, and popups get blocked. The return_url brings the
      // merchant back to this page.
      window.location.href = url;
      return url;
    },
  });
}

/** Opens Stripe's hosted Express dashboard (payouts, balance) in a new tab. */
export function useOpenStripeDashboard(axios: AxiosInstance) {
  return useMutation({
    mutationFn: async (storeId: string) => {
      const res = await axios.post(`${BASE}/dashboard-link`, { storeId });
      const url = (res.data?.data ?? res.data)?.url as string | undefined;
      if (!url) throw new Error("Missing dashboard URL from server");

      window.open(url, "_blank", "noopener,noreferrer");
      return url;
    },
  });
}

export function useDisconnectStripe(axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (storeId: string) => {
      const res = await axios.post(`${BASE}/disconnect`, { storeId });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments", "stripe-connect"] });
      qc.invalidateQueries({ queryKey: ["payments", "store-methods"] });
    },
  });
}

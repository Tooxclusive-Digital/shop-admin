"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export type BankAccount = {
  id: string;
  companyId: string;
  /** Null means the account is usable by every store in the company. */
  storeId: string | null;
  label: string;
  /** Settlement currency, from the owning store or the company. */
  currency: string | null;
  /** Paystack bank code — NGN accounts only, and only once verified. */
  bankCode: string | null;
  /** When Paystack confirmed the account. Null is normal: verification is
   * NGN-only, so non-Nigerian accounts are never verified. */
  verifiedAt: string | null;
  bankName: string;
  accountName: string;
  accountNumber: string;
  /** UK sort code / routing number. */
  sortCode: string | null;
  tin: string | null;
  /** What this account is used for. One account commonly serves several —
   * a sole trader has one and expects it to work everywhere. */
  usableForInvoice: boolean;
  usableForCheckout: boolean;
  /** Card payments (the POS machine) are recorded into this account. One
   * per store, or one company-wide. */
  defaultForCard: boolean;
  /** The Paystack subaccount destination. At most one per company. */
  isPayoutAccount: boolean;
  /** Set once Paystack has a subaccount for this account. */
  paystackSubaccountCode: string | null;
  /** Our cut, as agreed when the subaccount was created. */
  percentageCharge: string | null;
  /** Paystack holds the first payout after details change until it verifies
   * the account. Charges still succeed meanwhile. */
  payoutDetailsChangedAt: string | null;
  instructions: string | null;
  requireProof: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type CreateBankAccountInput = {
  label: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  sortCode?: string | null;
  tin?: string | null;
  sortOrder?: number;
  /** Paystack bank code — only when picked from the bank list. */
  bankCode?: string | null;
  /** True when Paystack resolved the account and returned this name. */
  verified?: boolean;
  usableForInvoice?: boolean;
  usableForCheckout?: boolean;
  defaultForCard?: boolean;
  instructions?: string | null;
  requireProof?: boolean;
};

export type UpdateBankAccountInput = Partial<CreateBankAccountInput>;

const QK = ["billing", "bank-accounts"] as const;

/**
 * @param opts.storeId Scopes the list to one store — its own accounts plus
 *   every company-wide one. Pass it when picking an account for a document,
 *   since another store's account may be in the wrong currency and would put
 *   the wrong bank details in front of a customer. Omit it when managing the
 *   full set in settings.
 * @param opts.enabled Defaults to true. Set false to hold the request until
 *   it's actually needed — the issue-invoice sheet only needs these once it
 *   opens, not on every page load.
 */
export function useListBankAccounts(opts?: {
  storeId?: string | null;
  enabled?: boolean;
}) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const storeId = opts?.storeId ?? null;

  // Held until the access token exists. Firing before it does sends an
  // unauthenticated request, which comes back 401 and — because the axios
  // interceptor treats a 401 as a session problem — reads as being signed
  // out rather than as a race on page load.
  const hasToken = !!session?.backendTokens?.accessToken;

  return useQuery({
    // Scoped lists are cached separately — a store's list is a different
    // result from the company-wide one.
    queryKey: [...QK, storeId ?? "all"],
    enabled: hasToken && (opts?.enabled ?? true),
    queryFn: async (): Promise<BankAccount[]> => {
      const res = await axios.get("/api/billing/bank-accounts", {
        params: storeId ? { storeId } : undefined,
      });
      return res.data.data;
    },
  });
}

export function useCreateBankAccount() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateBankAccountInput): Promise<BankAccount> => {
      const res = await axios.post("/api/billing/bank-accounts", input);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK });
      // Paystack's card derives its readiness from these rows — verifying an
      // account is exactly what makes it usable as a payout destination, so
      // leaving that cached shows a merchant stale state on another page.
      qc.invalidateQueries({ queryKey: ["payments"] });
    },
  });
}

export function useUpdateBankAccount() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...input
    }: UpdateBankAccountInput & { id: string }): Promise<BankAccount> => {
      const res = await axios.patch(`/api/billing/bank-accounts/${id}`, input);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK });
      // Paystack's card derives its readiness from these rows — verifying an
      // account is exactly what makes it usable as a payout destination, so
      // leaving that cached shows a merchant stale state on another page.
      qc.invalidateQueries({ queryKey: ["payments"] });
    },
  });
}

export function useDeleteBankAccount() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`/api/billing/bank-accounts/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK });
      // Paystack's card derives its readiness from these rows — verifying an
      // account is exactly what makes it usable as a payout destination, so
      // leaving that cached shows a merchant stale state on another page.
      qc.invalidateQueries({ queryKey: ["payments"] });
    },
  });
}

export type PaystackBank = {
  name: string;
  code: string;
  currency: string;
};

/**
 * Banks available for a currency.
 *
 * An empty list is meaningful rather than an error: Paystack covers NGN with
 * 283 banks and returns nothing for GBP, so an empty result is how the form
 * knows to fall back to a typed bank name and skip verification entirely.
 */
export function useListBanks(currency: string | null, enabled = true) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const hasToken = !!session?.backendTokens?.accessToken;

  return useQuery({
    queryKey: ["billing", "bank-accounts", "banks", currency ?? "NGN"],
    enabled: hasToken && enabled,
    // Effectively static — no reason to refetch while the merchant fills in
    // the rest of the form.
    staleTime: 1000 * 60 * 60,
    queryFn: async (): Promise<PaystackBank[]> => {
      const res = await axios.get("/api/billing/bank-accounts/banks", {
        params: { currency: currency ?? "NGN" },
      });
      return res.data.data ?? [];
    },
  });
}

/**
 * Resolves an account number to the name on the account.
 *
 * This is the whole of "verified": Paystack confirming the number and bank
 * belong to that name, so a typo can't quietly route a customer's payment to
 * someone else's account.
 */
export function useResolveAccount() {
  const axios = useAxiosAuth();
  return useMutation({
    mutationFn: async (input: { accountNumber: string; bankCode: string }) => {
      const res = await axios.get("/api/billing/bank-accounts/resolve", {
        params: input,
      });
      return res.data.data as {
        accountNumber: string;
        accountName: string | null;
      };
    },
  });
}

/**
 * Makes an account the one Paystack settles to.
 *
 * The subaccount is created from the account's own bank details, so nothing
 * is re-entered. Only a verified account qualifies — Paystack needs a real
 * bank code to settle, which is why this is unavailable outside Nigeria.
 */
export function useSetPayoutAccount() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    // storeId is passed so the Paystack card's status badge — which reads
    // the per-store payment_methods row — reflects reality rather than
    // whatever an earlier flow left behind.
    mutationFn: async ({
      id,
      storeId,
    }: {
      id: string;
      storeId: string | null;
    }) => {
      const res = await axios.post(
        `/api/billing/bank-accounts/${id}/payout`,
        {},
        { params: storeId ? { storeId } : undefined },
      );
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK });
      qc.invalidateQueries({ queryKey: ["payments"] });
    },
  });
}

export function useClearPayoutAccount() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await axios.post("/api/billing/bank-accounts/payout/clear");
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK });
      // Paystack's card derives its readiness from these rows — verifying an
      // account is exactly what makes it usable as a payout destination, so
      // leaving that cached shows a merchant stale state on another page.
      qc.invalidateQueries({ queryKey: ["payments"] });
    },
  });
}

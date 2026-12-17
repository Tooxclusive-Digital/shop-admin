"use client";

import { useState } from "react";
import Link from "next/link";
import type { AxiosInstance } from "axios";
import { FiArrowRight, FiCheck } from "react-icons/fi";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  useListBankAccounts,
  useSetPayoutAccount,
  type BankAccount,
} from "@/features/settings/bank-accounts/hooks/use-bank-accounts";
import { usePaystackSubaccountStatus } from "../hooks/use-paystack-subaccount";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";

/** Why an account can't receive Paystack payouts, or null if it can.
 *
 * Paystack settles to a subaccount, which needs a bank code it could
 * verify — so this is Nigeria-only. An account that can't be chosen is
 * still listed, disabled, because a merchant looking for one they added
 * needs to see why it isn't selectable rather than assume it vanished. */
function payoutBlockedReason(account: BankAccount): string | null {
  if (account.verifiedAt) return null;
  if (account.currency && account.currency !== "NGN") {
    return `Paystack can't verify ${account.currency} accounts`;
  }
  return "Not verified — re-save it to verify";
}

/**
 * Picks which Paystack card this merchant sees.
 *
 * Enterprise merchants keep their own Paystack account and paste their own
 * keys, so they get the ordinary credentials card with its Settings form.
 *
 * Everyone else settles through our integration, where the only thing to
 * configure is which bank account receives the money — and that is a bank
 * account, managed on the bank accounts page. So their card carries nothing
 * but the on/off toggle. Putting a second bank/account-number form here
 * would recreate the duplication that let a merchant update one copy and
 * leave customers paying into the other.
 *
 * The plan is resolved server-side rather than read from a local
 * subscription object, so this can't drift from the gate the payment service
 * applies when deciding which credentials to charge with.
 */
export function PaystackCard({
  storeId,
  axios,
  enabled,
  renderKeysCard,
  renderPlainCard,
}: {
  storeId: string | null;
  axios: AxiosInstance;
  enabled: boolean;
  /** The credentials card, for Enterprise. */
  renderKeysCard: () => React.ReactNode;
  /** The same card with no fields — a toggle and nothing else. Takes a
   * footer rendered inside the card, and an optional description override
   * so the fee can read as part of what the method is. */
  renderPlainCard: (
    footer: React.ReactNode,
    description?: string,
    enableBlockedReason?: string | null,
  ) => React.ReactNode;
}) {
  const { data: status, isLoading } = usePaystackSubaccountStatus(
    storeId,
    axios,
    enabled,
  );

  // Until the model is known, show the keys card — it's the pre-existing
  // behaviour, so a slow status call degrades to what merchants saw before
  // rather than to a blank space.
  if (isLoading || !status) return <>{renderKeysCard()}</>;

  if (status.model !== "subaccount") return <>{renderKeysCard()}</>;

  // The fee reads as part of what this method is, not as a separate notice —
  // it comes out of every sale, so it belongs in the sentence describing the
  // method rather than in a panel a merchant may skim past.
  const description =
    status.percentageCharge != null
      ? `Accept card & bank payments via Paystack. We charge ${status.percentageCharge}% per sale, and Paystack's fee is charged separately.`
      : undefined;

  // Turning Paystack on without a working payout account does nothing —
  // checkout filters card payments out entirely — so the toggle is blocked
  // rather than letting a merchant switch it on and wonder why cards never
  // appear. `connected` already requires a real Paystack subaccount, so a
  // flagged-but-unverified account doesn't satisfy it.
  const enableBlockedReason = status.connected
    ? null
    : "Choose a payout account first";

  return (
    <>
      {renderPlainCard(
        <PayoutAccountPicker
          currentAccountId={status.payoutAccountId ?? null}
          storeId={storeId}
        />,
        description,
        enableBlockedReason,
      )}
    </>
  );
}

/**
 * Which bank account Paystack settles to.
 *
 * Lives here rather than on the bank accounts page because it is
 * Paystack-specific. Choosing one creates the Paystack subaccount from that
 * account's own bank details — nothing is re-entered.
 */
function PayoutAccountPicker({
  currentAccountId,
  storeId,
}: {
  currentAccountId: string | null;
  storeId: string | null;
}) {
  const [open, setOpen] = useState(false);
  // Every store's accounts: Paystack pays one account per company, which
  // can belong to any store, so this store's list alone could hide the
  // account payouts already go to. Each is labelled with its store.
  const { data: accounts = [], isLoading } = useListBankAccounts();
  const { data: stores = [] } = useAccessibleStores();
  const storeName = (id: string) =>
    stores.length > 1 ? stores.find((s) => s.id === id)?.name : undefined;
  const setPayout = useSetPayoutAccount();

  const selected = accounts.find((a) => a.id === currentAccountId) ?? null;
  const selectedBlocked = selected ? payoutBlockedReason(selected) : null;
  const needsAttention = !currentAccountId || !!selectedBlocked;

  return (
    <div className="mt-4 space-y-2 border-t pt-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 text-xs">
          {/* Only an account Paystack can actually settle to gets to claim
              "Paid into" — naming an unusable one there while also saying
              payments won't work is the card arguing with itself. */}
          <div className="font-medium">
            {selected && !selectedBlocked ? "Paid into" : "Payout account"}
          </div>
          <div className="truncate text-muted-foreground">
            {!selected
              ? "None chosen"
              : selectedBlocked
                ? `${selected.label} — can't be used`
                : `${selected.label} · ${selected.bankName} ••••${selected.accountNumber.slice(-4)}`}
          </div>
        </div>

        <Button
          type="button"
          variant="clean"
          size="sm"
          onClick={() => setOpen(true)}
        >
          {selected ? "Change" : "Choose"}
        </Button>
      </div>

      {/* A flagged-but-unverified account is not a working payout
          destination — Paystack has no subaccount for it, so cards stay
          hidden at checkout. Saying nothing there would be a lie. */}
      {needsAttention && accounts.length > 0 && (
        <p className="text-xs text-amber-700">
          Card payments stay hidden at checkout until you choose an account
          Paystack can pay into.
        </p>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Where should Paystack pay you?</DialogTitle>
            <DialogDescription>
              Your share of each sale is paid straight into this account.
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading accounts…</p>
          ) : accounts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Add a bank account first, then choose it here.
            </p>
          ) : (
            <ul className="space-y-2">
              {accounts.map((a) => {
                const blocked = payoutBlockedReason(a);
                const isCurrent = a.id === currentAccountId;

                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      disabled={!!blocked || setPayout.isPending}
                      onClick={() => {
                        setPayout.mutate(
                          { id: a.id, storeId },
                          { onSuccess: () => setOpen(false) },
                        );
                      }}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-md border p-3 text-left text-sm",
                        isCurrent && "border-primary bg-primary/5",
                        blocked
                          ? "cursor-not-allowed opacity-60"
                          : !isCurrent && "hover:bg-muted",
                      )}
                    >
                      <FiCheck
                        className={cn(
                          "mt-0.5 h-4 w-4 shrink-0",
                          isCurrent ? "text-primary" : "opacity-0",
                        )}
                      />
                      <span className="min-w-0">
                        <span className="block font-medium">{a.label}</span>
                        <span className="block text-xs text-muted-foreground">
                          {a.bankName} · ••••{a.accountNumber.slice(-4)}
                          {storeName(a.storeId) && ` · ${storeName(a.storeId)}`}
                        </span>
                        {blocked && (
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {blocked}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <Link
            href="/settings/bank-accounts"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            Manage bank accounts
            <FiArrowRight className="h-3.5 w-3.5" />
          </Link>
        </DialogContent>
      </Dialog>
    </div>
  );
}

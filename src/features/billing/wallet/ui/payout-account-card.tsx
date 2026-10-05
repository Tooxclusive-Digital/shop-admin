import { Landmark } from "lucide-react";
import type { WalletPayoutAccount } from "../types/wallet.type";

/**
 * The account both Paystack and SalesCenta pay into. Read-only here: it's
 * the company's payout account, managed with the other bank accounts in
 * Settings, so a payout can't be redirected from the Wallet page.
 */
export function PayoutAccountCard({
  account,
}: {
  account: WalletPayoutAccount | null | undefined;
}) {
  const problem = !account
    ? "No payout account yet. Set one in Settings → Bank Accounts so you can be paid."
    : !account.canReceivePayouts
      ? "This account has no bank code, so payouts can't reach it. Update it in Settings → Bank Accounts."
      : null;

  return (
    <div
      className={
        problem
          ? "h-full rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5"
          : "h-full rounded-xl border bg-card p-4 sm:p-5"
      }
    >
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Landmark className="size-4" />
        Payout account
      </div>

      {account ? (
        <dl className="mt-3 space-y-2 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Bank</dt>
            <dd className="font-medium">{account.bankName}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Account number</dt>
            <dd className="font-medium tabular-nums tracking-wide">
              {account.accountNumber}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Account name</dt>
            <dd className="font-medium">{account.accountName}</dd>
          </div>
        </dl>
      ) : null}

      {problem ? (
        <p className="mt-3 text-xs text-amber-800">{problem}</p>
      ) : null}
    </div>
  );
}

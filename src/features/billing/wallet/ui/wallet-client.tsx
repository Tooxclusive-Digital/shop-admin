"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { Landmark, Wallet } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import { Button } from "@/shared/ui/button";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { useGetWallet } from "../hooks/use-wallet";
import type { WalletPayoutAccount } from "../types/wallet.type";
import { WalletPanel } from "./wallet-panel";

/**
 * Where SalesCenta's payouts go. The company's payout account, the same
 * one Paystack settles to, so it's changed in one place: Bank Accounts.
 */
function PayoutAccountStrip({
  account,
}: {
  account: WalletPayoutAccount | null;
}) {
  const problem = !account
    ? "Add a payout account so SalesCenta can pay you."
    : !account.canReceivePayouts
      ? "This account has no bank code, so payouts can't reach it. Update it in Bank Accounts."
      : null;

  return (
    <div
      className={
        problem
          ? "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3"
          : "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3"
      }
    >
      <div className="flex min-w-0 items-center gap-3">
        <Landmark className="size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Payouts go to</p>
          {account ? (
            <p className="truncate text-sm font-medium">
              {account.bankName} ····{account.accountNumberLast4}
              <span className="font-normal text-muted-foreground">
                {" "}
                · {account.accountName}
              </span>
            </p>
          ) : (
            <p className="text-sm font-medium">No payout account yet</p>
          )}
          {problem ? <p className="text-xs text-amber-800">{problem}</p> : null}
        </div>
      </div>
      <Button asChild size="sm" variant={account ? "outline" : "default"}>
        <Link
          href={
            account
              ? `/settings/bank-accounts/${account.id}`
              : "/settings/bank-accounts"
          }
        >
          {account ? "Change" : "Add payout account"}
        </Link>
      </Button>
    </div>
  );
}

export function WalletClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const {
    data: wallet,
    isLoading,
    error,
    refetch,
  } = useGetWallet(session, axios);

  const header = (
    <PageHeader
      title="Wallet"
      description="What SalesCenta owes you for international sales, and where it's paid."
      tooltip="When a shopper abroad pays in their own currency, SalesCenta takes the payment and owes you your price, less the 1% commission. Each sale is held for 14 days after the order is fulfilled, in case the shopper cancels, then paid to your payout account on the next Monday."
    />
  );

  if (isLoading) return <Loading />;

  if (error || !wallet) {
    return (
      <div className="space-y-4">
        {header}
        <EmptyState
          icon={<Wallet />}
          title="Couldn't load your wallet"
          description={getApiErrorMessage(error)}
          primaryAction={{ label: "Try again", onClick: () => refetch() }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}
      <PayoutAccountStrip account={wallet.payoutAccount} />
      <WalletPanel wallet={wallet} />
    </div>
  );
}

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Landmark } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { DataTable } from "@/shared/ui/data-table";
import { EmptyState } from "@/shared/ui/empty-state";
import { useFormatMoney } from "@/shared/utils/format-money";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { isNotFoundError, useGetPayout } from "../hooks/use-payouts";
import { formatPayoutDate, PayoutStatusBadge } from "./payout-columns";
import { payoutTransactionColumns } from "./payout-transaction-columns";
import { PayoutTransactionMobileRow } from "./payout-transaction-mobile-row";
import { PayoutsUnavailableState } from "./payouts-unavailable-state";

export function PayoutDetailClient({ payoutId }: { payoutId: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { fromMinor } = useFormatMoney();
  const date = useSearchParams().get("date");

  const { data, isLoading, error, refetch } = useGetPayout(
    payoutId,
    date,
    session,
    axios,
  );

  const back = <BackButton href="/wallet" label="Wallet" />;

  if (!date) {
    return (
      <div className="space-y-4">
        {back}
        <EmptyState
          icon={<Landmark />}
          title="Open this payout from your payouts list"
          primaryAction={{ label: "Go to Wallet", href: "/wallet" }}
        />
      </div>
    );
  }

  if (isLoading) return <Loading />;

  if (error) {
    return (
      <div className="space-y-4">
        {back}
        {isNotFoundError(error) ? (
          <EmptyState
            icon={<Landmark />}
            title="Payout not found"
            description="This payout isn't one of yours, or Paystack no longer lists it."
            primaryAction={{ label: "Back to Wallet", href: "/wallet" }}
          />
        ) : (
          <EmptyState
            icon={<Landmark />}
            title="Couldn't load this payout"
            description={getApiErrorMessage(error)}
            primaryAction={{ label: "Try again", onClick: () => refetch() }}
          />
        )}
      </div>
    );
  }

  if (data && !data.available) {
    return (
      <div className="space-y-4">
        {back}
        <PayoutsUnavailableState reason={data.reason} />
      </div>
    );
  }

  if (!data?.available) return null;

  const { payout, transactions } = data;
  const hasDeductions = !!payout.deductionsMinor;

  return (
    <div className="space-y-6">
      <div>
        {back}
        <PageHeader
          title={`Payout · ${formatPayoutDate(payout.settlementDate)}`}
        />
      </div>

      <dl className="grid grid-cols-2 gap-4 rounded-xl border bg-card p-5 sm:grid-cols-4">
        <div className="space-y-1">
          <dt className="text-xs text-muted-foreground">Paid to bank</dt>
          <dd className="text-lg font-semibold">
            {fromMinor(payout.paidOutMinor, payout.currency)}
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-xs text-muted-foreground">Sales</dt>
          <dd className="text-lg font-semibold">
            {fromMinor(payout.salesMinor, payout.currency)}
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-xs text-muted-foreground">Fees</dt>
          <dd className="text-lg font-semibold">
            {fromMinor(payout.feesMinor, payout.currency)}
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-xs text-muted-foreground">Status</dt>
          <dd>
            <PayoutStatusBadge status={payout.status} />
          </dd>
        </div>
        {hasDeductions && (
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">Deductions</dt>
            <dd className="text-lg font-semibold">
              {fromMinor(payout.deductionsMinor, payout.currency)}
            </dd>
          </div>
        )}
      </dl>

      <DataTable
        columns={payoutTransactionColumns(
          fromMinor,
          payout.currency,
          "You received",
        )}
        data={transactions}
        mobileRow={PayoutTransactionMobileRow}
        onRowClick={(t) => router.push(`/sales/orders/${t.orderId}`)}
        canClickRow={(t) => !!t.orderId}
        tableMeta={{ currency: payout.currency }}
        emptyState={{
          icon: <Landmark />,
          title: "No orders listed for this payout",
          description: "Paystack hasn't listed the payments in this payout.",
        }}
      />
    </div>
  );
}

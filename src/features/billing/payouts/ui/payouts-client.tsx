"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { format, subDays } from "date-fns";
import { Landmark } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { DataTable } from "@/shared/ui/data-table";
import { EmptyState } from "@/shared/ui/empty-state";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useFormatMoney } from "@/shared/utils/format-money";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import {
  useGetPayouts,
  useGetPendingPayouts,
  useGetWallet,
} from "../hooks/use-payouts";
import type { Payout } from "../types/payout.type";
import { formatPayoutDate, payoutColumns } from "./payout-columns";
import { payoutTransactionColumns } from "./payout-transaction-columns";
import { PayoutTransactionMobileRow } from "./payout-transaction-mobile-row";
import { PayoutsMobileRow } from "./payouts-mobile-row";
import { PayoutsUnavailableState } from "./payouts-unavailable-state";
import { PayoutFigure as Figure } from "./payout-figure";
import { WalletPanel } from "./wallet-panel";

type RangeDays = "30" | "90" | "365";
type Tab = "payouts" | "awaiting" | "international";

const RANGE_LABEL: Record<RangeDays, string> = {
  "30": "Last 30 days",
  "90": "Last 90 days",
  "365": "Last 12 months",
};

const DAY = "yyyy-MM-dd";

export function PayoutsClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const router = useRouter();
  const { fromMinor } = useFormatMoney();
  const [rangeDays, setRangeDays] = useState<RangeDays>("90");
  const [tab, setTab] = useState<Tab | null>(null);

  const range = useMemo(() => {
    const today = new Date();
    return {
      from: format(subDays(today, Number(rangeDays)), DAY),
      to: format(today, DAY),
    };
  }, [rangeDays]);

  const { data, isLoading, error, refetch } = useGetPayouts(
    range,
    session,
    axios,
  );
  const { data: pending } = useGetPendingPayouts(session, axios);
  // International sales, paid by SalesCenta (shoppers who paid in their own
  // currency). Only shown to merchants who have any.
  const { data: wallet } = useGetWallet(session, axios);
  const hasWallet =
    !!wallet && (wallet.entries.length > 0 || wallet.payouts.length > 0);

  const header = (children?: React.ReactNode) => (
    <PageHeader
      title="Payouts"
      description="Money paid into your bank from your sales."
      tooltip="Paystack pays your share of card and bank-transfer payments into your payout account, usually the next business day. International sales, which shoppers paid to SalesCenta in their own currency, are paid out by SalesCenta on Mondays. Open a payout to see the orders it covers and the fees taken from each."
    >
      {children}
    </PageHeader>
  );

  if (isLoading) return <Loading />;

  if (error && !hasWallet) {
    return (
      <div className="space-y-4">
        {header()}
        <EmptyState
          icon={<Landmark />}
          title="Couldn't load your payouts"
          description={getApiErrorMessage(error)}
          primaryAction={{ label: "Try again", onClick: () => refetch() }}
        />
      </div>
    );
  }

  if (data && !data.available && !hasWallet) {
    return (
      <div className="space-y-4">
        {header()}
        <PayoutsUnavailableState reason={data.reason} />
      </div>
    );
  }

  const payouts = data?.available ? data.payouts : [];
  const awaiting = pending?.available ? pending : null;
  const awaitingCount = awaiting?.transactions.length ?? 0;

  const paid = payouts.filter((p) => p.status === "success");
  const paidOutMinor = paid.reduce((sum, p) => sum + (p.paidOutMinor ?? 0), 0);
  const lastPaid = paid[0];
  const currency = awaiting?.currency ?? payouts[0]?.currency;

  // Paystack's own payouts aren't there for a merchant on their own keys,
  // or before they've connected, but SalesCenta's still can be.
  const paystackReady = !!data?.available;

  // Land on whichever list has something in it.
  const activeTab: Tab =
    tab ??
    (!paystackReady
      ? "international"
      : payouts.length === 0 && awaitingCount > 0
        ? "awaiting"
        : "payouts");

  const chips: FilterChip<Tab>[] = [
    ...(paystackReady
      ? ([
          { value: "payouts", label: "Payouts" },
          {
            value: "awaiting",
            label: "Awaiting payout",
            count: awaitingCount,
            showZero: false,
          },
        ] as FilterChip<Tab>[])
      : []),
    ...(hasWallet
      ? ([
          { value: "international", label: "International" },
        ] as FilterChip<Tab>[])
      : []),
  ];

  const chipBar = (
    <FilterChips<Tab>
      value={activeTab}
      onChange={setTab}
      chips={chips}
      wrap={false}
      scrollable
    />
  );

  if (activeTab === "international" && wallet) {
    return (
      <div className="space-y-4">
        {header()}
        <WalletPanel wallet={wallet} toolbarLeft={chipBar} />
      </div>
    );
  }

  const openPayout = (p: Payout) => {
    const day = p.settlementDate?.slice(0, 10);
    if (day) router.push(`/sales/payouts/${p.id}?date=${day}`);
  };

  return (
    <div className="space-y-4">
      {header(
        <Select
          value={rangeDays}
          onValueChange={(v) => setRangeDays(v as RangeDays)}
        >
          <SelectTrigger className="h-8 w-40" aria-label="Date range">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {(Object.keys(RANGE_LABEL) as RangeDays[]).map((value) => (
              <SelectItem key={value} value={value}>
                {RANGE_LABEL[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>,
      )}

      <div className="mt-10 grid grid-cols-1 gap-3 rounded-xl border bg-card p-4 sm:grid-cols-3 sm:gap-6 sm:p-5">
        <Figure
          label="On the way to your bank"
          value={fromMinor(awaiting?.totalMinor ?? 0, currency)}
          note={
            awaitingCount > 0
              ? `${awaitingCount} payment${awaitingCount === 1 ? "" : "s"} awaiting payout`
              : "Nothing waiting"
          }
        />
        <Figure
          label="Paid out"
          value={fromMinor(paidOutMinor, currency)}
          note={RANGE_LABEL[rangeDays]}
        />
        <Figure
          label="Last payout"
          value={lastPaid ? fromMinor(lastPaid.paidOutMinor, lastPaid.currency) : "—"}
          note={
            lastPaid ? formatPayoutDate(lastPaid.settlementDate) : "No payouts yet"
          }
        />
      </div>

      <div className="mt-6">
        {activeTab === "payouts" ? (
          <DataTable
            columns={payoutColumns(fromMinor)}
            data={payouts}
            mobileRow={PayoutsMobileRow}
            onRowClick={openPayout}
            toolbarLeft={chipBar}
            emptyState={{
              icon: <Landmark />,
              title: "No payouts in this period",
              description:
                "Paystack usually pays you the next business day after a sale. A new payout account's first payout can take longer while Paystack verifies it.",
            }}
          />
        ) : (
          <DataTable
            columns={payoutTransactionColumns(
              fromMinor,
              awaiting?.currency ?? "NGN",
              "You'll receive",
            )}
            data={awaiting?.transactions ?? []}
            mobileRow={PayoutTransactionMobileRow}
            tableMeta={{ currency: awaiting?.currency }}
            toolbarLeft={chipBar}
            emptyState={{
              icon: <Landmark />,
              title: "Nothing awaiting payout",
              description:
                "Every payment so far is in a payout. New sales show here until Paystack pays them out.",
            }}
          />
        )}
      </div>
    </div>
  );
}

// features/credits/components/credits-client.tsx
"use client";

import { useEffect, useRef, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useSearchParams } from "next/navigation";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { MetricStrip } from "@/features/analytics/core/ui/metric-strip";
import {
  DataTable,
  type DataTableMobileRowProps,
} from "@/shared/ui/data-table";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { formatOrderDate } from "@/features/orders/lib/order-date";
import { FilterChips } from "@/shared/ui/filter-chips";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { format, parseISO, isValid } from "date-fns";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import {
  useGetCreditBalance,
  useGetCreditTransactions,
} from "../hooks/use-credits";
import type { CreditChannel, CreditTransaction } from "../types/credits.types";
import { useVerifyTopup } from "@/features/subscription/hooks/use-subscriptions";
import { BuyCreditsModal } from "@/features/subscription/ui/buy-credits-modal";
import { getCreditTransactionVariant } from "@/shared/lib/status-variants";

type ChannelTab = "all" | "email" | "sms";

const transactionColumns: ColumnDef<CreditTransaction>[] = [
  {
    id: "type",
    header: "Type",
    cell: ({ row }) => {
      const type = row.original.type;
      return (
        <Badge variant={getCreditTransactionVariant(type)}>
          {type.charAt(0).toUpperCase() + type.slice(1)}
        </Badge>
      );
    },
  },
  {
    id: "channel",
    header: "Channel",
    cell: ({ row }) => (
      <span className="text-sm capitalize">{row.original.channel}</span>
    ),
  },
  {
    id: "amount",
    header: "Amount",
    cell: ({ row }) => {
      const amount = row.original.amount;
      return (
        <span className="text-sm font-medium tabular-nums">
          {amount > 0 ? "+" : ""}
          {amount.toLocaleString()} credits
        </span>
      );
    },
  },
  {
    id: "balanceAfter",
    header: "Balance after",
    cell: ({ row }) => (
      <span className="text-sm">
        {row.original.balanceAfter.toLocaleString()}
      </span>
    ),
  },
  {
    id: "note",
    header: "Note",
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {row.original.note ?? row.original.referenceType ?? "—"}
      </span>
    ),
  },
  {
    id: "date",
    header: "Date",
    cell: ({ row }) => {
      const iso = row.original.createdAt;
      if (!iso) return <span className="text-sm">—</span>;
      const date = parseISO(iso);
      return (
        <span className="text-sm">
          {isValid(date) ? format(date, "MMM d, yyyy, h:mm a") : iso}
        </span>
      );
    },
  },
];

/** Credits in or out on a phone: why and when, how many and what's left. */
function CreditMobileRow({ row }: DataTableMobileRowProps<CreditTransaction>) {
  const t = row.original;
  return (
    <MobileListRow
      title={
        t.note ??
        t.referenceType ??
        t.type.charAt(0).toUpperCase() + t.type.slice(1)
      }
      lines={[
        t.channel === "sms" ? "SMS" : "Email",
        t.createdAt && formatOrderDate(t.createdAt),
        `${t.balanceAfter.toLocaleString()} left after`,
      ]}
      amount={`${t.amount > 0 ? "+" : ""}${t.amount.toLocaleString()}`}
      status={
        <Badge variant={getCreditTransactionVariant(t.type)}>
          {t.type.charAt(0).toUpperCase() + t.type.slice(1)}
        </Badge>
      }
    />
  );
}

export default function CreditsClient() {
  const { data: session, status: authStatus } = useSession();
  const axios = useAxiosAuth();
  const searchParams = useSearchParams();
  const verifiedRef = useRef(false);
  const owner = session?.user?.role === "owner";

  const [buyOpen, setBuyOpen] = useState(false);
  const [tab, setTab] = useState<ChannelTab>("all");

  const params = useMemo(
    () => ({
      channel: tab === "all" ? undefined : (tab as CreditChannel),
      limit: 500,
      offset: 0,
    }),
    [tab],
  );

  const {
    data: balance,
    isLoading: balanceLoading,
    refetch: refetchBalance,
  } = useGetCreditBalance(session, axios);

  const {
    data: transactions,
    isLoading: txLoading,
    refetch: refetchTx,
  } = useGetCreditTransactions(session, axios, params);

  const verifyTopup = useVerifyTopup(session, axios);

  // ── Handle return from Paystack ───────────────────────────
  useEffect(() => {
    if (authStatus !== "authenticated") return;
    if (verifiedRef.current) return;

    const topupSuccess = searchParams.get("topup");
    const reference =
      searchParams.get("reference") ?? searchParams.get("trxref");

    if (topupSuccess !== "success" || !reference) return;

    verifiedRef.current = true;

    // clear URL params immediately
    window.history.replaceState({}, "", "/marketing/credits");

    verifyTopup
      .mutateAsync(reference)
      .then(() => {
        toast.success("Credits added to your account!");
        refetchBalance();
        refetchTx();
      })
      .catch((err: unknown) => {
        toast.error(
          err instanceof Error
            ? err.message
            : "Payment received but credits not added. Please contact support.",
        );
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authStatus]);

  if (authStatus === "loading") return <Loading />;

  const rows = transactions?.rows ?? [];

  return (
    <section className="space-y-6">
      <PageHeader title="Credits">
        {owner && <Button onClick={() => setBuyOpen(true)}>Buy credits</Button>}
      </PageHeader>

      <MetricStrip
        isLoading={balanceLoading}
        lead={{
          label: "Credits left",
          value: (balance?.balance ?? 0).toLocaleString(),
        }}
        metrics={[
          {
            label: "Credits so far",
            value: (balance?.lifetimeCredits ?? 0).toLocaleString(),
          },
          {
            label: "Used",
            value: (
              (balance?.lifetimeCredits ?? 0) - (balance?.balance ?? 0)
            ).toLocaleString(),
          },
        ]}
      />

      {/* ── Transaction history ── */}
      <DataTable
        columns={transactionColumns}
        data={txLoading ? [] : rows}
        mobileRow={CreditMobileRow}
        filterKey="note"
        filterPlaceholder="Search transactions..."
        emptyState={{
          title: "No transactions yet",
          description: "Credit top-ups and campaign sends will appear here.",
        }}
        toolbarLeft={
          <FilterChips<ChannelTab>
            value={tab}
            onChange={setTab}
            chips={[
              { value: "all", label: "All", count: transactions?.count },
              { value: "email", label: "Email", showZero: false },
              { value: "sms", label: "SMS", showZero: false },
            ]}
            wrap
          />
        }
      />

      <BuyCreditsModal open={buyOpen} onClose={() => setBuyOpen(false)} />
    </section>
  );
}

"use client";

import { CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { AnalyticsPanel } from "./analytics-panel";
import { Skeleton } from "@/shared/ui/skeleton";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { InvoiceStatusBucket } from "../hooks/use-commerce-overview";

// Unsettled first: they're what the card is for.
const ROWS = [
  { key: "issued", label: "Issued", href: "/sales/invoices?status=issued" },
  {
    key: "partially_paid",
    label: "Partially paid",
    href: "/sales/invoices?status=partially_paid",
  },
  { key: "paid", label: "Paid", href: "/sales/invoices?status=paid" },
] as const;

/**
 * Invoices by status: how much is owed, then each status as a row with
 * its count and a thin bar, each linking to that filtered list. It
 * replaces an unlabelled bar chart in green, orange and blue with a
 * legend underneath.
 */
export function InvoicesStatusChart({
  unpaid,
  byStatus,
  isLoading,
}: {
  unpaid?: InvoiceStatusBucket;
  byStatus?: Record<string, InvoiceStatusBucket>;
  isLoading?: boolean;
}) {
  const { compact } = useFormatMoney();

  if (isLoading) {
    return (
      <AnalyticsPanel title="Invoices" className="h-full">
        <Skeleton className="h-40 w-full rounded-lg" />
      </AnalyticsPanel>
    );
  }

  const counts = ROWS.map((r) => ({
    ...r,
    count: byStatus?.[r.key]?.count ?? 0,
  }));
  const total = counts.reduce((sum, r) => sum + r.count, 0);
  const totalOutstanding = unpaid?.outstandingBalanceMinor ?? 0;

  return (
    <AnalyticsPanel
      title="Invoices"
      description={
        total ? `${compact(totalOutstanding / 100)} owed to you` : undefined
      }
      action={{ href: "/sales/invoices" }}
      className="h-full"
    >
      {total ? (
        <ul className="space-y-3.5">
          {counts.map((r) => (
            <li key={r.key}>
              <Link
                href={r.href}
                className="group block rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="group-hover:underline">{r.label}</span>
                  <span className="font-medium tabular-nums">{r.count}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  {/* The status colours of the invoice badges: issued is
                      waiting, part-paid is part of the way, paid is done. */}
                  <div
                    className={cn(
                      "h-full rounded-full",
                      r.key === "paid"
                        ? "bg-emerald-500"
                        : r.key === "partially_paid"
                          ? "bg-amber-500"
                          : "bg-sky-500",
                    )}
                    style={{ width: `${(r.count / total) * 100}%` }}
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex h-40 flex-col items-center justify-center gap-1 text-center">
          <span
            aria-hidden
            className="mb-2 flex size-10 items-center justify-center rounded-xl border bg-card text-muted-foreground shadow-xs [&_svg]:size-5"
          >
            <CircleCheck />
          </span>
          <div className="text-sm font-semibold">All invoices settled</div>
          <p className="text-xs text-muted-foreground">
            Nothing outstanding right now.
          </p>
        </div>
      )}
    </AnalyticsPanel>
  );
}

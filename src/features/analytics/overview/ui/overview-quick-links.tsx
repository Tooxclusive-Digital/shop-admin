"use client";

import Link from "next/link";
import { ShoppingBag, PauseCircle, Truck, FileText } from "lucide-react";

function QuickActionPill({
  href,
  label,
  count,
  icon,
  accent,
}: {
  href: string;
  label: string;
  count: number;
  icon: React.ReactNode;
  /** A chart token — tints the pill's background and icon tile, a light
   * wash matching the summary cards above rather than the neutral grey
   * every pill used to share. */
  accent: string;
}) {
  const isEmpty = !count;

  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 rounded-full border py-1.5 pl-2 pr-4 text-sm transition-colors hover:border-foreground/30 ${
        isEmpty ? "text-muted-foreground" : "text-foreground"
      }`}
      style={
        isEmpty
          ? undefined
          : {
              backgroundColor: `color-mix(in oklch, ${accent} 8%, var(--card))`,
            }
      }
    >
      {/* A light per-metric tint, not the shared neutral grey — matches
          the summary cards above. Skipped when the pill is empty (isEmpty
          below still applies via the muted text), so a count of zero
          reads as quiet rather than falsely inviting a tap. */}
      <span
        className="flex h-6 w-6 items-center justify-center rounded-full"
        style={{
          backgroundColor: isEmpty
            ? "var(--muted)"
            : `color-mix(in oklch, ${accent} 22%, white)`,
          color: isEmpty ? "var(--muted-foreground)" : accent,
        }}
      >
        {icon}
      </span>
      {label}
      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
        {isEmpty ? "—" : count}
      </span>
    </Link>
  );
}

/**
 * Shopify-style quick-action pills below the Overview summary stats. Counts
 * come from useHomeSummary (GET /api/dashboard/home-summary), which
 * orchestrates the same underlying queries each pill used to hit
 * separately (grossSalesCards for orders/on-hold, OrderDispatchService for
 * dispatches, QuoteService for new quotes).
 */
export function OverviewQuickLinks({
  recentOrdersCount,
  dispatchRequestsCount,
  showDispatchRequests,
  ordersOnHoldCount,
  newQuotesCount,
}: {
  recentOrdersCount: number;
  dispatchRequestsCount: number;
  /** Dispatches is an Enterprise-only feature — the pill would otherwise
   * link a self-serve merchant straight to a locked page. */
  showDispatchRequests: boolean;
  ordersOnHoldCount: number;
  newQuotesCount: number;
}) {
  return (
    <div className="mt-4 mb-4 space-y-2 text-center">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <QuickActionPill
          href="/analytics/pages?tab=recent-orders"
          label="Recent orders"
          accent="var(--chart-1)"
          count={recentOrdersCount}
          icon={<ShoppingBag className="h-3.5 w-3.5" />}
        />
        <QuickActionPill
          href="/sales/orders"
          label="Orders on hold"
          accent="var(--chart-2)"
          count={ordersOnHoldCount}
          icon={<PauseCircle className="h-3.5 w-3.5" />}
        />
        {showDispatchRequests && (
          <QuickActionPill
            href="/inventory/dispatches"
            label="Dispatch requests"
            accent="oklch(0.68 0.14 300)"
            count={dispatchRequestsCount}
            icon={<Truck className="h-3.5 w-3.5" />}
          />
        )}
        <QuickActionPill
          href="/sales/rfqs"
          label="New quotes"
          accent="var(--chart-4)"
          count={newQuotesCount}
          icon={<FileText className="h-3.5 w-3.5" />}
        />
      </div>
    </div>
  );
}

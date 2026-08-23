"use client";

import Link from "next/link";
import { ShoppingBag, PauseCircle, Truck, FileText } from "lucide-react";

function QuickActionPill({
  href,
  label,
  count,
  icon,
}: {
  href: string;
  label: string;
  count: number;
  icon: React.ReactNode;
}) {
  const isEmpty = !count;

  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 rounded-full border bg-card py-1.5 pl-2 pr-4 text-sm transition-colors hover:border-foreground/30 ${
        isEmpty ? "text-muted-foreground" : "text-foreground"
      }`}
    >
      {/* One neutral icon treatment everywhere on this page — a pill with
          a live count reads as "has your attention" through weight/text
          color and the count badge itself, not a colored icon backdrop. */}
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground">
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
      <h3 className="text-xs mb-4 font-semibold text-muted-foreground">
        Quick actions
      </h3>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <QuickActionPill
          href="/analytics/pages?tab=recent-orders"
          label="Recent orders"
          count={recentOrdersCount}
          icon={<ShoppingBag className="h-3.5 w-3.5" />}
        />
        <QuickActionPill
          href="/sales/orders"
          label="Orders on hold"
          count={ordersOnHoldCount}
          icon={<PauseCircle className="h-3.5 w-3.5" />}
        />
        {showDispatchRequests && (
          <QuickActionPill
            href="/inventory/dispatches"
            label="Dispatch requests"
            count={dispatchRequestsCount}
            icon={<Truck className="h-3.5 w-3.5" />}
          />
        )}
        <QuickActionPill
          href="/sales/rfqs"
          label="New quotes"
          count={newQuotesCount}
          icon={<FileText className="h-3.5 w-3.5" />}
        />
      </div>
    </div>
  );
}

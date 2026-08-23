"use client";

import { Banknote, Eye, Users, PackageCheck, Receipt } from "lucide-react";
import { Skeleton } from "@/shared/ui/skeleton";
import { useFormatMoney } from "@/shared/utils/format-money";
import { TrendBadge } from "@/shared/ui/trend-badge";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

function Stat({
  label,
  value,
  icon,
  deltaPct,
  isLoading,
  isEmpty,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  deltaPct: number | null;
  isLoading?: boolean;
  /** No data for this metric in range — shows a quiet dash instead of a
   * literal 0/₦0.00, and skips the trend badge (nothing to compare). */
  isEmpty?: boolean;
}) {
  return (
    <div className="flex h-[110px] flex-col justify-between rounded-xl border bg-card p-4 transition-colors hover:border-foreground/20">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-muted-foreground">
          {label}
        </span>
        {/* One neutral icon treatment across every stat — the number and
            its trend badge carry the meaning, not five competing hues. */}
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground">
          {icon}
        </span>
      </div>

      <div className="min-w-0">
        {isLoading ? (
          <Skeleton className="h-5 w-24" />
        ) : isEmpty ? (
          <div className="text-lg font-bold text-muted-foreground/50">—</div>
        ) : (
          <div className="text-lg font-bold tabular-nums text-foreground">
            {value}
          </div>
        )}
        {!isLoading && !isEmpty && <TrendBadge pct={deltaPct} />}
      </div>
    </div>
  );
}

/**
 * A single merged summary row for the Overview homepage — Gross sales and
 * Orders fulfilled (from the commerce bundle) alongside Page views and
 * Visits (from the website/traffic overview), instead of two separate
 * 4-tile stat grids. Both underlying queries are already fetched by
 * SalesAnalyticsClient / AnalyticsOverviewFeature elsewhere on this page —
 * this component takes the same already-loaded data as props rather than
 * re-fetching, so there's no duplicate network request.
 */
export function OverviewSummaryCards({
  grossSalesMinor,
  grossSalesDeltaPct,
  fulfilledOrders,
  fulfilledOrdersDeltaPct,
  pageViews,
  pageViewsDeltaPct,
  visits,
  visitsDeltaPct,
  aovMinor,
  aovDeltaPct,
  isLoading,
  currency,
}: {
  grossSalesMinor?: number | null;
  grossSalesDeltaPct?: number | null;
  fulfilledOrders?: number | null;
  fulfilledOrdersDeltaPct?: number | null;
  pageViews?: number | null;
  pageViewsDeltaPct?: number | null;
  visits?: number | null;
  visitsDeltaPct?: number | null;
  aovMinor?: number | null;
  aovDeltaPct?: number | null;
  isLoading?: boolean;
  currency?: string | null;
}) {
  const { compactFromMinor } = useFormatMoney();

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <Stat
        label="Gross sales"
        value={compactFromMinor(grossSalesMinor ?? 0, currency ?? undefined)}
        icon={<Banknote className="h-3.5 w-3.5" />}
        deltaPct={grossSalesDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!grossSalesMinor}
      />
      <Stat
        label="Page views"
        value={fmtInt(pageViews ?? 0)}
        icon={<Eye className="h-3.5 w-3.5" />}
        deltaPct={pageViewsDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!pageViews}
      />
      <Stat
        label="Visits"
        value={fmtInt(visits ?? 0)}
        icon={<Users className="h-3.5 w-3.5" />}
        deltaPct={visitsDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!visits}
      />
      <Stat
        label="Avg. order value"
        value={compactFromMinor(aovMinor ?? 0, currency ?? undefined)}
        icon={<Receipt className="h-3.5 w-3.5" />}
        deltaPct={aovDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!aovMinor}
      />
      <Stat
        label="Orders fulfilled"
        value={fmtInt(fulfilledOrders ?? 0)}
        icon={<PackageCheck className="h-3.5 w-3.5" />}
        deltaPct={fulfilledOrdersDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!fulfilledOrders}
      />
    </div>
  );
}

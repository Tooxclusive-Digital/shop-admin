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
  iconColor,
  iconBg,
  deltaPct,
  isLoading,
  isEmpty,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  iconColor: string;
  iconBg: string;
  deltaPct: number | null;
  isLoading?: boolean;
  /** No data for this metric in range — shows a quiet dash instead of a
   * literal 0/₦0.00, and skips the trend badge (nothing to compare). */
  isEmpty?: boolean;
}) {
  return (
    <div className="flex h-[110px] flex-col justify-between rounded-xl border bg-card p-4 transition-shadow hover:shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-muted-foreground">
          {label}
        </span>
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full ${iconBg} ${iconColor}`}
        >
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
        iconColor="text-violet-600 dark:text-violet-400"
        iconBg="bg-violet-50 dark:bg-violet-950"
        deltaPct={grossSalesDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!grossSalesMinor}
      />
      <Stat
        label="Page views"
        value={fmtInt(pageViews ?? 0)}
        icon={<Eye className="h-3.5 w-3.5" />}
        iconColor="text-blue-600 dark:text-blue-400"
        iconBg="bg-blue-50 dark:bg-blue-950"
        deltaPct={pageViewsDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!pageViews}
      />
      <Stat
        label="Visits"
        value={fmtInt(visits ?? 0)}
        icon={<Users className="h-3.5 w-3.5" />}
        iconColor="text-cyan-600 dark:text-cyan-400"
        iconBg="bg-cyan-50 dark:bg-cyan-950"
        deltaPct={visitsDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!visits}
      />
      <Stat
        label="Avg. order value"
        value={compactFromMinor(aovMinor ?? 0, currency ?? undefined)}
        icon={<Receipt className="h-3.5 w-3.5" />}
        iconColor="text-amber-600 dark:text-amber-400"
        iconBg="bg-amber-50 dark:bg-amber-950"
        deltaPct={aovDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!aovMinor}
      />
      <Stat
        label="Orders fulfilled"
        value={fmtInt(fulfilledOrders ?? 0)}
        icon={<PackageCheck className="h-3.5 w-3.5" />}
        iconColor="text-emerald-600 dark:text-emerald-400"
        iconBg="bg-emerald-50 dark:bg-emerald-950"
        deltaPct={fulfilledOrdersDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!fulfilledOrders}
      />
    </div>
  );
}

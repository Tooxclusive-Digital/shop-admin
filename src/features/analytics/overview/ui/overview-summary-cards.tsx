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
  accent,
  deltaPct,
  isLoading,
  isEmpty,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  /** A chart token, e.g. "var(--chart-1)". Tints the icon tile only — a
   * light wash, not the solid fill Plugins uses, since these cards are
   * dense with numbers already and a loud icon would compete with them. */
  accent: string;
  deltaPct: number | null;
  isLoading?: boolean;
  /** No data for this metric in range — shows a quiet dash instead of a
   * literal 0/₦0.00, and skips the trend badge (nothing to compare). */
  isEmpty?: boolean;
}) {
  return (
    <div
      className="flex h-[110px] flex-col justify-between rounded-xl border p-4 transition-colors hover:border-foreground/20"
      style={{
        backgroundColor: `color-mix(in oklch, ${accent} 6%, var(--card))`,
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-muted-foreground">
          {label}
        </span>
        {/* A light per-metric tint, not the neutral grey every stat used
            to share — enough to give each card a face to pick out at a
            glance without the icon outweighing the number below it. */}
        <span
          className="flex h-6 w-6 items-center justify-center rounded-full"
          style={{
            backgroundColor: `color-mix(in oklch, ${accent} 22%, white)`,
            color: accent,
          }}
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
        accent="var(--chart-4)"
        value={compactFromMinor(grossSalesMinor ?? 0, currency ?? undefined)}
        icon={<Banknote className="h-3.5 w-3.5" />}
        deltaPct={grossSalesDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!grossSalesMinor}
      />
      <Stat
        label="Page views"
        accent="var(--chart-1)"
        value={fmtInt(pageViews ?? 0)}
        icon={<Eye className="h-3.5 w-3.5" />}
        deltaPct={pageViewsDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!pageViews}
      />
      <Stat
        label="Visits"
        accent="var(--chart-3)"
        value={fmtInt(visits ?? 0)}
        icon={<Users className="h-3.5 w-3.5" />}
        deltaPct={visitsDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!visits}
      />
      <Stat
        label="Avg. order value"
        accent="var(--chart-2)"
        value={compactFromMinor(aovMinor ?? 0, currency ?? undefined)}
        icon={<Receipt className="h-3.5 w-3.5" />}
        deltaPct={aovDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!aovMinor}
      />
      <Stat
        label="Orders fulfilled"
        accent="oklch(0.68 0.14 300)"
        value={fmtInt(fulfilledOrders ?? 0)}
        icon={<PackageCheck className="h-3.5 w-3.5" />}
        deltaPct={fulfilledOrdersDeltaPct ?? null}
        isLoading={isLoading}
        isEmpty={!fulfilledOrders}
      />
    </div>
  );
}

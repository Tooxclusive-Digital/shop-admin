// src/features/analytics/commerce/ui/sales-analytics-client.tsx
"use client";

import React from "react";
import { useSession } from "next-auth/react";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { usePlanFeature } from "@/features/subscription/hooks/use-plan-feature";
import { CommerceSalesChartToday } from "./commerce-sales-chart-today";
import { CommerceGrossSalesCards } from "./commerce-gross-sales-cards";
import { InvoicesStatusChart } from "./outstanding-invoices-card";
import { LatestPaymentsCard } from "./latest-payments-card";
import { RecentOrdersCard } from "./recent-orders-card";
import { TopProductsCard } from "./top-products-card";
import { Skeleton } from "@/shared/ui/skeleton";
import { useCommerceOverviewBundle } from "../hooks/use-commerce-overview";

const SalesAnalyticsClient = ({
  range,
  channelPie,
  showSummary = true,
  showChartAndBreakdowns,
  showRecentLists = true,
  showTopProducts,
  showLatestPayments = true,
  recentOrdersLimit = 10,
}: {
  range: { from: string; to: string; storeId?: string | null };
  channelPie?: React.ReactNode;
  /** Gross-sales stat row + sales-over-time chart + invoices/channel
   * breakdowns. Off by default on pages that already render an equivalent
   * summary above this (e.g. the deep Analytics page's ExtendedSalesCards),
   * since showSummary controls the stat cards specifically — see
   * showChartAndBreakdowns to pull in the chart/invoices/channel pie
   * without duplicating stat cards a page already has. */
  showSummary?: boolean;
  /** Sales-over-time chart + invoices status + channel pie, independent of
   * the stat-cards row above. Defaults to whatever showSummary is, so
   * existing callers relying on showSummary's old all-in-one behavior are
   * unaffected; pass this explicitly to decouple the two. */
  showChartAndBreakdowns?: boolean;
  /** Recent orders card. Off on pages that show it elsewhere. */
  showRecentLists?: boolean;
  /** Top products card specifically. Defaults to showRecentLists, so
   * existing callers keep the old "recent lists = orders + products
   * together" behavior; pass this explicitly to decouple the two (e.g.
   * Overview keeps Recent Orders but drops Top Products, which now lives
   * on the Analytics tab instead). */
  showTopProducts?: boolean;
  /** Latest payments card specifically. Off on the homepage, which keeps
   * just Recent orders + Top products as a 2-column row. */
  showLatestPayments?: boolean;
  /** How many rows the Recent orders card shows. 10 on the overview
   * (homepage), 5 on the Analytics Sales tab where it sits beside shorter
   * cards. */
  recentOrdersLimit?: number;
}) => {
  const showChart = showChartAndBreakdowns ?? showSummary;
  const showProducts = showTopProducts ?? showRecentLists;
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { hasAccess: hasInvoicing } = usePlanFeature("invoicing");

  const q = useCommerceOverviewBundle(
    {
      ...range,
      storeId: activeStoreId ?? undefined,
      topProductsLimit: 5,
      recentOrdersLimit,
      paymentsLimit: 5,
      topProductsBy: "revenue",
    },
    session,
  );

  if (q.isLoading) {
    return (
      <div className="space-y-6">
        {showSummary || showChart ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-8 space-y-6">
              {showSummary && <Skeleton className="h-40 w-full rounded-xl" />}
              {showChart && (
                <Skeleton className="h-[380px] w-full rounded-xl" />
              )}
              {showRecentLists && (
                <Skeleton className="h-[380px] w-full rounded-xl" />
              )}
            </div>
            <div className="md:col-span-4 space-y-6">
              {showChart && hasInvoicing && (
                <Skeleton className="h-[220px] w-full rounded-xl" />
              )}
              {showChart && (
                <Skeleton className="h-[380px] w-full rounded-xl" />
              )}
              {showProducts && (
                <Skeleton className="h-[380px] w-full rounded-xl" />
              )}
            </div>
          </div>
        ) : (
          showRecentLists && (
            <div
              className={`grid grid-cols-1 gap-6 items-stretch ${
                showLatestPayments ? "md:grid-cols-3" : "md:grid-cols-2"
              }`}
            >
              {showLatestPayments && (
                <Skeleton className="h-[380px] w-full rounded-xl" />
              )}
              <Skeleton className="h-[380px] w-full rounded-xl" />
              <Skeleton className="h-[380px] w-full rounded-xl" />
            </div>
          )
        )}
        {(showSummary || showChart) && showRecentLists && showLatestPayments && (
          <Skeleton className="h-[380px] w-full rounded-xl" />
        )}
      </div>
    );
  }

  const bundle = q.data;

  if (!bundle) return null;

  // Plain grid path: no chart/breakdowns, just the recent-lists row(s) —
  // used when a page wants only Recent orders / Top products / Latest
  // payments with no stat cards or chart at all (e.g. Overview's trimmed
  // layout composes this separately from its own stat row).
  if (!showSummary && !showChart) {
    return (
      showRecentLists && (
        <div
          className={`grid grid-cols-1 gap-6 items-stretch ${
            showLatestPayments ? "md:grid-cols-3" : "md:grid-cols-2"
          }`}
        >
          {showLatestPayments && (
            <LatestPaymentsCard
              rows={bundle.latestPayments}
              isLoading={q.isLoading}
            />
          )}

          <RecentOrdersCard
            rows={bundle.recentOrders}
            isLoading={q.isLoading}
          />

          <TopProductsCard rows={bundle.topProducts} isLoading={q.isLoading} />
        </div>
      )
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-8 space-y-6">
          {showSummary && (
            <CommerceGrossSalesCards
              data={bundle.grossCards}
              isLoading={q.isLoading}
              hasRangeSelector={false}
            />
          )}

          {showChart && (
            <CommerceSalesChartToday
              range={range}
              data={bundle.salesTimeseries}
              isLoading={q.isLoading}
              bucket={bundle.bucket}
            />
          )}

          {showRecentLists && (
            <RecentOrdersCard
              rows={bundle.recentOrders}
              isLoading={q.isLoading}
            />
          )}
        </div>

        <div className="md:col-span-4 space-y-6">
          {showChart && hasInvoicing && (
            <InvoicesStatusChart
              unpaid={bundle.invoiceSummary?.unpaid}
              byStatus={bundle.invoiceSummary?.byStatus}
              isLoading={q.isLoading}
            />
          )}
          {showChart && channelPie}

          {showProducts && (
            <TopProductsCard
              rows={bundle.topProducts}
              isLoading={q.isLoading}
            />
          )}
        </div>
      </div>

      {showRecentLists && showLatestPayments && (
        <LatestPaymentsCard
          rows={bundle.latestPayments}
          isLoading={q.isLoading}
        />
      )}
    </>
  );
};

export default SalesAnalyticsClient;

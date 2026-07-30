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
  showRecentLists = true,
  showLatestPayments = true,
  recentOrdersLimit = 10,
}: {
  range: { from: string; to: string; storeId?: string | null };
  channelPie?: React.ReactNode;
  /** Gross-sales stat row + sales-over-time chart + channel pie. Off by
   * default on pages that already render an equivalent summary above this
   * (e.g. the deep Analytics page's ExtendedSalesCards). */
  showSummary?: boolean;
  /** Recent orders / top products (+ latest payments, unless disabled
   * separately). Off on pages that already show these lists elsewhere
   * (e.g. the Analytics page). */
  showRecentLists?: boolean;
  /** Latest payments card specifically. Off on the homepage, which keeps
   * just Recent orders + Top products as a 2-column row. */
  showLatestPayments?: boolean;
  /** How many rows the Recent orders card shows. 10 on the overview
   * (homepage), 5 on the Analytics Sales tab where it sits beside shorter
   * cards. */
  recentOrdersLimit?: number;
}) => {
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
        {showSummary ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-8 space-y-6">
              <Skeleton className="h-40 w-full rounded-xl" />
              <Skeleton className="h-[380px] w-full rounded-xl" />
              {showRecentLists && (
                <Skeleton className="h-[380px] w-full rounded-xl" />
              )}
            </div>
            <div className="md:col-span-4 space-y-6">
              {hasInvoicing && (
                <Skeleton className="h-[220px] w-full rounded-xl" />
              )}
              <Skeleton className="h-[380px] w-full rounded-xl" />
              {showRecentLists && (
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
        {showSummary && showRecentLists && showLatestPayments && (
          <Skeleton className="h-[380px] w-full rounded-xl" />
        )}
      </div>
    );
  }

  const bundle = q.data;

  if (!bundle) return null;

  if (!showSummary) {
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
          <CommerceGrossSalesCards
            data={bundle.grossCards}
            isLoading={q.isLoading}
            hasRangeSelector={false}
          />

          <CommerceSalesChartToday
            range={range}
            data={bundle.salesTimeseries}
            isLoading={q.isLoading}
            bucket={bundle.bucket}
          />

          {showRecentLists && (
            <RecentOrdersCard
              rows={bundle.recentOrders}
              isLoading={q.isLoading}
            />
          )}
        </div>

        <div className="md:col-span-4 space-y-6">
          {hasInvoicing && (
            <InvoicesStatusChart
              unpaid={bundle.invoiceSummary?.unpaid}
              byStatus={bundle.invoiceSummary?.byStatus}
              isLoading={q.isLoading}
            />
          )}
          {channelPie}

          {showRecentLists && (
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

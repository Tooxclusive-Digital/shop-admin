"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { subDays } from "date-fns";
import type { DateRange } from "react-day-picker";
import { DateRangePicker } from "@/shared/ui/date-range-picker";
import PageHeader from "@/shared/ui/page-header";
import { AnalyticsOverviewFeature } from "@/features/analytics/core/ui/anaytics-overview-feature";
import SalesAnalyticsClient from "@/features/analytics/core/ui/sales-analytics-client";
import { CommerceOrdersByChannelPie } from "@/features/analytics/overview/ui/commerce-order-by-channel";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

function toIso(d: Date) {
  return d.toISOString();
}

// Dashboard homepage overview — everyone lands here regardless of role, so
// it can't be nav-gated. Website/traffic analytics (visits, conversion,
// top pages, traffic sources) has no financial figures and is shown to
// everyone. The Sales section (cards, chart, channel breakdown, recent
// orders/payments/products) carries revenue, so it's rendered only for
// roles with analytics.read (owner/manager/accountant) — other roles just
// don't see that section, rather than the whole page being blocked.
export function WebsiteOverviewClient() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const userPermissions = (session?.permissions ?? []) as string[];
  const canViewSales = userPermissions.includes("analytics.read");

  const [range, setRange] = React.useState<DateRange>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  const commerceRange = {
    from: range.from ? toIso(range.from) : "",
    to: range.to ? toIso(range.to) : "",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Overview"
          description={
            canViewSales
              ? "Sales performance and storefront traffic at a glance"
              : "Visits, conversion, and traffic sources for your store"
          }
        />
        <DateRangePicker
          value={range}
          onChange={(r) => r && setRange(r)}
          placeholder="Select range"
          className="h-8"
        />
      </div>

      {canViewSales && (
        <div className="space-y-6">
          <SalesAnalyticsClient
            range={commerceRange}
            channelPie={
              <CommerceOrdersByChannelPie
                session={session}
                activeStoreId={activeStoreId}
                range={commerceRange}
              />
            }
            showLatestPayments={false}
          />
        </div>
      )}

      <AnalyticsOverviewFeature range={commerceRange} />
    </div>
  );
}

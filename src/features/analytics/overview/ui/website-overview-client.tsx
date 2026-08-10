"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import type { DateRange } from "react-day-picker";
import {
  OverviewDateRangePicker,
  OverviewPresetDropdown,
} from "@/shared/ui/overview-date-range-picker";
import PageHeader from "@/shared/ui/page-header";
import { AnalyticsOverviewFeature } from "@/features/analytics/core/ui/anaytics-overview-feature";
import SalesAnalyticsClient from "@/features/analytics/core/ui/sales-analytics-client";
import { CommerceOrdersByChannelPie } from "@/features/analytics/overview/ui/commerce-order-by-channel";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  Preset,
  usePresetRange,
} from "@/features/analytics/core/hooks/use-preset-range";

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

  const [preset, setPreset] = React.useState<Preset>("30d");
  const [customRange, setCustomRange] = React.useState<DateRange | undefined>();
  const [calendarOpen, setCalendarOpen] = React.useState(false);

  const range = usePresetRange(preset, {
    from: customRange?.from,
    to: customRange?.to,
  });

  const commerceRange = { from: range.from, to: range.to };
  const resolvedRange: DateRange = {
    from: range.displayFrom ? new Date(range.displayFrom) : undefined,
    to: range.displayTo ? new Date(range.displayTo) : undefined,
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
        <div className="flex items-center gap-2">
          <OverviewPresetDropdown
            preset={preset}
            onPresetChange={setPreset}
            onRequestCalendar={() => setCalendarOpen(true)}
          />
          <OverviewDateRangePicker
            preset={preset}
            onPresetChange={setPreset}
            customRange={customRange}
            onCustomRangeChange={setCustomRange}
            resolvedRange={resolvedRange}
            open={calendarOpen}
            onOpenChange={setCalendarOpen}
          />
        </div>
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

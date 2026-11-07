"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import type { DateRange } from "react-day-picker";
import {
  OverviewDateRangePicker,
  OverviewPresetDropdown,
} from "@/shared/ui/overview-date-range-picker";
import PageHeader from "@/shared/ui/page-header";
import { OverviewSummaryCards } from "./overview-summary-cards";
import { OverviewQuickLinks } from "./overview-quick-links";
import { AskZuriInline } from "./ask-zuri-inline";
import { TipsCarousel } from "./tips-carousel";
import { useHomeSummary } from "../hooks/use-home-summary";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  Preset,
  usePresetRange,
} from "@/features/analytics/core/hooks/use-preset-range";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useNavContext } from "@/features/admin-nav/hooks/use-nav-context";
import { useFollowUpsDueCount } from "@/features/pipeline/hooks/use-pipeline";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { planHasFeature } from "@/features/subscription/config/plan-features.map";

// The backend compares each range with the window of equal length just
// before it, so only fixed-length presets can name that window exactly.
function comparisonLabel(preset: Preset) {
  if (preset === "7d") return "vs previous 7 days";
  if (preset === "30d") return "vs previous 30 days";
  return "vs the period before";
}

// Same wording as the app's Home.
function greeting(name?: string | null) {
  const hour = new Date().getHours();
  const part =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return name ? `${part}, ${name}` : part;
}

// Dashboard homepage overview — everyone lands here regardless of role, so
// it can't be nav-gated. What's on it depends on the role: the summary
// figures need analytics.read (Marketing gets traffic alone), and the
// backend leaves out whatever the person can't see. Deeper website/traffic
// breakdowns (top pages, funnel, traffic sources) live on the Analytics
// tab's Website section now, not here.
export function WebsiteOverviewClient() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const axios = useAxiosAuth();

  const { permissions } = useAuthPermissions();
  const canSeeAnalytics = permissions.includes("analytics.read");

  const { data: subscription } = useGetMySubscription(session, axios);
  const canUseDispatch = planHasFeature(
    subscription?.plan.name ?? "Free",
    "dispatch",
  );

  const { data: nav } = useNavContext(session, axios);
  const followUpsOn =
    nav?.plugins?.follow_ups === true && permissions.includes("deals.read");
  const { data: followUpsDue = 0 } = useFollowUpsDueCount(followUpsOn);

  const [preset, setPreset] = React.useState<Preset>("30d");
  const [customRange, setCustomRange] = React.useState<DateRange | undefined>();
  const [calendarOpen, setCalendarOpen] = React.useState(false);

  const range = usePresetRange(preset, {
    from: customRange?.from,
    to: customRange?.to,
  });

  const resolvedRange: DateRange = {
    from: range.displayFrom ? new Date(range.displayFrom) : undefined,
    to: range.displayTo ? new Date(range.displayTo) : undefined,
  };

  const { data: summary, isLoading: summaryLoading } = useHomeSummary(
    { from: range.from, to: range.to, storeId: activeStoreId },
    session,
  );
  const canSeeTraffic = canSeeAnalytics || summary?.visits !== undefined;

  return (
    <div className="space-y-6">
      <div
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        data-tour="overview-header"
      >
        <PageHeader
          title={greeting(session?.user?.firstName)}
          description="Here's what's happening in your store."
        />
        <div className="flex items-center gap-2">
          <div
            className="flex items-center gap-2"
            data-tour="overview-date-range"
          >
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
      </div>

      <div className="space-y-6">
        {/* Thin Shopify-style summary — one merged stat row (Gross sales
            + Orders fulfilled from commerce, Page views + Visits from
            website traffic) instead of two separate 4-tile grids. Total
            Orders/chart/invoices status/channel pie/top products/latest
            payments/recent-orders list all moved to the Analytics tab
            (Sales section) rather than being duplicated here. */}
        {canSeeTraffic && (
          <div data-tour="overview-summary">
            <OverviewSummaryCards
              showSales={canSeeAnalytics}
              grossSalesMinor={summary?.grossSalesMinor}
              grossSalesDeltaPct={summary?.grossSalesDeltaPct}
              fulfilledOrders={summary?.fulfilledOrders}
              fulfilledOrdersDeltaPct={summary?.fulfilledOrdersDeltaPct}
              pageViews={summary?.pageViews}
              pageViewsDeltaPct={summary?.pageViewsDeltaPct}
              visits={summary?.visits}
              visitsDeltaPct={summary?.visitsDeltaPct}
              aovMinor={summary?.aovMinor}
              aovDeltaPct={summary?.aovDeltaPct}
              currency={summary?.currency}
              isLoading={summaryLoading}
              comparisonLabel={comparisonLabel(preset)}
            />
          </div>
        )}

        {/* Zuri's routes need analytics.read, so it'd fail for anyone else. */}
        {canSeeAnalytics && (
          <div className="pt-8">
            <AskZuriInline />
          </div>
        )}

        <div data-tour="overview-quick-links" className="pt-2">
          <OverviewQuickLinks
            recentOrdersCount={summary?.recentOrdersCount ?? 0}
            dispatchRequestsCount={summary?.dispatchRequestsCount ?? 0}
            showDispatchRequests={canUseDispatch}
            ordersOnHoldCount={summary?.ordersOnHoldCount ?? 0}
            newQuotesCount={summary?.newQuotesCount ?? 0}
            showFollowUps={followUpsOn}
            followUpsDueCount={followUpsDue}
          />
        </div>
      </div>

      <div data-tour="overview-tips">
        <TipsCarousel />
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import type { DateRange } from "react-day-picker";
import {
  OverviewDateRangePicker,
  OverviewPresetDropdown,
} from "@/shared/ui/overview-date-range-picker";
import PageHeader from "@/shared/ui/page-header";
import { greeting } from "@/shared/lib/greeting";
import { OverviewSummaryCards } from "./overview-summary-cards";
import { OverviewNeedsYou } from "./overview-needs-you";
import { AskAssistantInline } from "./ask-assistant-inline";
import { DoMoreCards } from "./do-more-cards";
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
import { useOrderCountsForTabs } from "@/features/orders/hooks/use-order-counts";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { planHasFeature } from "@/features/subscription/config/plan-features.map";
import { usePlanFeature } from "@/features/subscription/hooks/use-plan-feature";
import { useLiveView } from "@/features/analytics/live/hooks/use-live-view";
import { useWebTimeseries } from "@/features/analytics/core/hooks/use-web-insights";
import {
  useCommerceSalesTimeseries,
  type SalesChartPreset,
} from "../hooks/use-commerce-overview";

// The backend compares each range with the window of equal length just
// before it, so only fixed-length presets can name that window exactly.
function comparisonLabel(preset: Preset) {
  // Short: "prev", not "previous" or "the prev".
  if (preset === "7d") return "vs prev 7 days";
  if (preset === "30d") return "vs prev 30 days";
  return "vs prev period";
}

// Dashboard homepage overview — everyone lands here regardless of role, so
// it can't be nav-gated. What's on it depends on the role: the summary
// figures need analytics.read (Marketing gets traffic alone), and the
// backend leaves out whatever the person can't see. Deeper website/traffic
// breakdowns (top pages, funnel, traffic sources) live on the Analytics
// tab's Website section now, not here.
const SALES_PRESETS = [
  "today",
  "yesterday",
  "7d",
  "30d",
  "90d",
  "365d",
  "12m",
] as const satisfies readonly SalesChartPreset[];

export function WebsiteOverviewClient() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const axios = useAxiosAuth();

  const { permissions, isResolving } = useAuthPermissions();
  const canSeeAnalytics = permissions.includes("analytics.read");
  const canReadOrders = permissions.includes("orders.read");

  const { data: subscription } = useGetMySubscription(session, axios);
  const canUseDispatch = planHasFeature(
    subscription?.plan.name ?? "Free",
    "dispatch",
  );
  const canUseDeliveries =
    subscription?.status === "trialing" ||
    planHasFeature(subscription?.plan.name ?? "Free", "deliveries");

  // A rider (Logistics Officer) has nothing here: no orders, no figures.
  // Their home is the Deliveries page.
  const router = useRouter();
  const isRider =
    !isResolving &&
    permissions.includes("deliveries.read") &&
    !canReadOrders &&
    !canSeeAnalytics;
  React.useEffect(() => {
    if (isRider && canUseDeliveries) router.replace("/deliveries");
  }, [isRider, canUseDeliveries, router]);

  // The Live view's plan (Growth and up, and every trial).
  const liveView = usePlanFeature("analyticsDeep");
  const showLive = canSeeAnalytics && liveView.hasAccess;
  // Polls only when shown (no session, no requests).
  const live = useLiveView(
    activeStoreId ?? null,
    showLive ? (session ?? null) : null,
  );

  const { data: nav } = useNavContext(session, axios);
  const followUpsOn =
    nav?.plugins?.follow_ups === true && permissions.includes("deals.read");
  const { data: followUpsDue = 0 } = useFollowUpsDueCount(followUpsOn);

  // The Orders tabs' own counts, so a row always matches what it opens.
  const orderCounts = useOrderCountsForTabs(
    session,
    axios,
    canReadOrders ? activeStoreId : null,
  );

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

  // The figures' trend lines. Sales come by named range only, so a
  // custom range shows the figures without their lines.
  const salesPreset = (SALES_PRESETS as readonly string[]).includes(preset)
    ? (preset as SalesChartPreset)
    : null;
  const salesSeries = useCommerceSalesTimeseries(
    { preset: salesPreset ?? "30d", storeId: activeStoreId },
    canSeeAnalytics && salesPreset ? session : null,
  );
  const webSeries = useWebTimeseries(
    { from: range.from, to: range.to, storeId: activeStoreId },
    canSeeTraffic ? session : null,
  );
  const trends = React.useMemo(() => {
    const sales = salesSeries.data ?? [];
    const web = webSeries.data ?? [];
    return {
      sales: sales.map((p) => Number(p.salesMinor) || 0),
      orders: sales.map((p) => Number(p.orders) || 0),
      // A day without orders has no average: left out, not drawn as 0.
      aov: sales
        .filter((p) => Number(p.orders) > 0)
        .map((p) => Number(p.salesMinor) / Number(p.orders)),
      visits: web.map((p) => Number(p.visits) || 0),
      pageViews: web.map((p) => Number(p.pageViews) || 0),
    };
  }, [salesSeries.data, webSeries.data]);

  return (
    <div className="space-y-6">
      <div
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        data-tour="overview-header"
      >
        <PageHeader title={greeting(session?.user?.firstName)} />
        {/* It only moves the figures, so it goes when there are none. */}
        {canSeeTraffic && (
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
        )}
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
              liveVisitors={showLive ? (live.data?.visitors ?? 0) : undefined}
              trends={trends}
            />
          </div>
        )}

        <div className="pt-8">
          <AskAssistantInline />
        </div>

        <div data-tour="overview-needs-you" className="pt-2">
          <OverviewNeedsYou
            role={session?.user?.role}
            isLoading={isResolving || summaryLoading || orderCounts.isLoading}
            available={{
              onHold: canReadOrders,
              toFulfil:
                canReadOrders && nav?.capabilities?.hasProducts !== false,
              followUps: followUpsOn,
              dispatch:
                canUseDispatch &&
                permissions.includes("inventory.dispatches.read"),
              quotes: permissions.includes("quotes.read"),
            }}
            counts={{
              onHold: orderCounts.onHold,
              toFulfil: orderCounts.paid,
              followUps: followUpsDue,
              dispatch: summary?.dispatchRequestsCount ?? 0,
              quotes: summary?.newQuotesCount ?? 0,
            }}
          />
        </div>
      </div>

      <div data-tour="overview-do-more">
        <DoMoreCards />
      </div>
    </div>
  );
}

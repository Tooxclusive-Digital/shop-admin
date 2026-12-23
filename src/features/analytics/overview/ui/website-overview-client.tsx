"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import type { DateRange } from "react-day-picker";
import {
  OverviewDateRangePicker,
  OverviewPresetDropdown,
  overviewRangeLabel,
} from "@/shared/ui/overview-date-range-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { CHANNEL_DISPLAY_OPTIONS } from "@/features/orders/config/channel-options";
import {
  OverviewSummaryCards,
  type SummaryDetails,
} from "./overview-summary-cards";
import type { DetailPoint } from "./metric-detail";
import { OverviewNeedsYou } from "./overview-needs-you";
import { AskAssistantInline } from "./ask-assistant-inline";
import { DoMoreCards } from "./do-more-cards";
import { HolidaySnowToggle } from "./holiday-snow-toggle";
import { LatestOrders } from "./latest-orders";
import { cn } from "@/lib/utils";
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
// The channel filter. A walk-in sale is a POS-till sale or one rung up
// on the manual-order form, two channels underneath but one to a
// merchant, as on the Orders page's labels.
const HOME_CHANNELS = [
  { value: "online", label: "Online" },
  { value: "pos,manual", label: "Walk-in" },
  ...CHANNEL_DISPLAY_OPTIONS.filter(
    (o) => !["online", "pos", "manual"].includes(o.value),
  ).map(({ value, label }) => ({ value, label })),
];

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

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

  // "all", or order channels comma-separated (Walk-in is two).
  const [channel, setChannel] = React.useState("all");
  // Narrows the sales figures only: visits, page views and visitors right
  // now are the website's and stay on the row whatever's picked (Tyler,
  // 2026-12-12).
  const channelParam = channel === "all" ? undefined : channel;

  const { data: summary, isLoading: summaryLoading } = useHomeSummary(
    {
      from: range.from,
      to: range.to,
      storeId: activeStoreId,
      channel: channelParam,
    },
    session,
  );
  const canSeeTraffic = canSeeAnalytics || summary?.visits !== undefined;

  // The window just before, of the same length: what the cards' dashed
  // lines show, and what the summary's changes are measured against.
  const previous = React.useMemo(() => {
    const from = new Date(range.from).getTime();
    const to = new Date(range.to).getTime();
    return {
      from: new Date(from - (to - from)).toISOString(),
      to: range.from,
      label: overviewRangeLabel({
        from: new Date(from - (to - from)),
        to: new Date(from - 1),
      }),
    };
  }, [range.from, range.to]);
  // A day or less reads by the time of day.
  const intraday =
    new Date(range.to).getTime() - new Date(range.from).getTime() <=
    DAY_MS + HOUR_MS;

  // The figures' cards' charts. Sales go by dates (and a named range
  // too, for a backend that doesn't take dates yet).
  const salesPreset = (SALES_PRESETS as readonly string[]).includes(preset)
    ? (preset as SalesChartPreset)
    : undefined;
  const salesSession = canSeeAnalytics ? session : null;
  const salesBucket = intraday ? "15m" : "day";
  const salesSeries = useCommerceSalesTimeseries(
    {
      preset: salesPreset,
      from: range.from,
      to: range.to,
      bucket: salesBucket,
      channel: channelParam,
      storeId: activeStoreId,
    },
    salesSession,
  );
  const prevSalesSeries = useCommerceSalesTimeseries(
    {
      from: previous.from,
      to: previous.to,
      bucket: salesBucket,
      channel: channelParam,
      storeId: activeStoreId,
    },
    salesSession,
  );
  const webSession = canSeeTraffic ? session : null;
  const webBucket = intraday ? "hour" : "day";
  const webSeries = useWebTimeseries(
    {
      from: range.from,
      to: range.to,
      storeId: activeStoreId,
      bucket: webBucket,
    },
    webSession,
  );
  const prevWebSeries = useWebTimeseries(
    {
      from: previous.from,
      to: previous.to,
      storeId: activeStoreId,
      bucket: webBucket,
    },
    webSession,
  );

  const rangeLabel = overviewRangeLabel(resolvedRange);
  const details = React.useMemo((): SummaryDetails => {
    type SalesPoint = { t: string; orders: number; salesMinor: number };
    type WebPoint = { t: string; visits: number; pageViews: number };
    const sales = (points: SalesPoint[] = []) => ({
      sales: points.map((p) => ({ t: p.t, value: Number(p.salesMinor) || 0 })),
      orders: points.map((p) => ({ t: p.t, value: Number(p.orders) || 0 })),
      // A bucket without orders has no average: a gap, not a 0.
      aov: points.map((p): DetailPoint => ({
        t: p.t,
        value:
          Number(p.orders) > 0 ? Number(p.salesMinor) / Number(p.orders) : null,
      })),
    });
    const web = (points: WebPoint[] = []) => ({
      visits: points.map((p) => ({ t: p.t, value: Number(p.visits) || 0 })),
      pageViews: points.map((p) => ({
        t: p.t,
        value: Number(p.pageViews) || 0,
      })),
    });
    const now = { ...sales(salesSeries.data), ...web(webSeries.data) };
    const before = {
      ...sales(prevSalesSeries.data),
      ...web(prevWebSeries.data),
    };
    const pair = (key: keyof typeof now) => ({
      current: now[key],
      previous: before[key],
    });
    return {
      axis: intraday ? "time" : "date",
      rangeLabel,
      previousRangeLabel: previous.label,
      series: {
        sales: pair("sales"),
        orders: pair("orders"),
        aov: pair("aov"),
        visits: pair("visits"),
        pageViews: pair("pageViews"),
      },
    };
  }, [
    salesSeries.data,
    prevSalesSeries.data,
    webSeries.data,
    prevWebSeries.data,
    intraday,
    previous.label,
    rangeLabel,
  ]);

  // A store without an order yet has nothing to list.
  const showLatestOrders =
    canReadOrders && (orderCounts.isLoading || orderCounts.all > 0);

  return (
    <div className="@container/home relative space-y-6">
      {/* No greeting: the page opens on the range and the figures. */}
      <h1 className="sr-only">Home</h1>
      {/* It only moves the figures, so it goes when there are none. */}
      {canSeeTraffic && (
        <div
          className={cn(
            "relative flex flex-wrap items-center gap-2 sm:justify-end",
            // Level with gross sales, which has a row to itself.
            canSeeAnalytics &&
              "@3xl/home:absolute @3xl/home:top-0 @3xl/home:right-0 @3xl/home:z-10",
          )}
          data-tour="overview-header"
        >
          {/* Channels narrow the sales figures, so only for those who
              see them. */}
          {canSeeAnalytics && (
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger className="w-36" aria-label="Channel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="all">All channels</SelectItem>
                {HOME_CHANNELS.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <div
            className="flex items-center gap-2"
            data-tour="overview-date-range"
          >
            {/* The date picker has the same presets: one is enough on a
                phone. */}
            <OverviewPresetDropdown
              className="hidden sm:flex"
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
          {/* Where the filters fill the row (phones, small tablets) it sits
              under them, level with gross sales. */}
          <HolidaySnowToggle
            className={
              canSeeAnalytics
                ? "@max-xl/home:absolute @max-xl/home:top-[calc(100%+24px)] @max-xl/home:right-0 @max-xl/home:z-10"
                : undefined
            }
          />
        </div>
      )}
      {!canSeeTraffic && (
        <HolidaySnowToggle className="absolute top-0 right-0 z-10" />
      )}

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
              details={details}
            />
          </div>
        )}

        <div className="pt-6">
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

      <div className="flex flex-col gap-10 pt-6 @4xl/home:flex-row">
        {showLatestOrders && (
          <div className="min-w-0 flex-1">
            <LatestOrders />
          </div>
        )}
        {/* Empty once there is nothing left to suggest: the orders then
            take the whole width. */}
        <div
          data-tour="overview-do-more"
          className={cn(
            "empty:hidden",
            showLatestOrders ? "shrink-0 @4xl/home:w-[340px]" : "flex-1",
          )}
        >
          <DoMoreCards besideOrders={showLatestOrders} />
        </div>
      </div>
    </div>
  );
}

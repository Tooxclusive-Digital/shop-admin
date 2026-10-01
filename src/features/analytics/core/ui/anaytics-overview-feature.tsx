"use client";

import { useSession } from "next-auth/react";
import {
  useDashboardOverview,
  useDashboardTopPages,
  useDashboardLandingPages,
} from "../hooks/use-dashboard-overview";
import { AnalyticsOverviewCards } from "./analytics-overview-cards";
import { LandingPagesCard } from "./landing-card";
import { TopPagesCard } from "./top-page-card";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  useTrafficSources,
  useConversionFunnel,
  useWebTimeseries,
} from "../hooks/use-web-insights";
import { TrafficSourcesCard } from "./traffic-sources-card";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { usePlanFeature } from "@/features/subscription/hooks/use-plan-feature";
import { ConversionFunnelCard } from "./conversion-funnel-card";
import {
  NoPageViewsIllustration,
  NoFunnelDataIllustration,
} from "./analytics-empty-illustrations";

function RowEmptyState({
  illustration,
  title,
  description,
}: {
  illustration: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border bg-card p-8 text-center">
      {illustration}
      <div className="text-sm font-semibold">{title}</div>
      <p className="max-w-xs text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

export function AnalyticsOverviewFeature({
  range,
  showOverviewCards = true,
}: {
  range: { from: string; to: string; storeId?: string | null };
  /** Off on pages that already render an equivalent stat row using this
   * same data (e.g. Overview's merged Gross sales/Page views/Visits/Orders
   * card), so the numbers aren't shown twice. */
  showOverviewCards?: boolean;
}) {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  // Overview cards + their trend are basic-tier; the four insight
  // sub-sections (pages, traffic, funnel) are Growth+ — gate them with an
  // upgrade card instead of letting their requests 403.
  const { hasAccess: hasDeepAnalytics } = usePlanFeature("analyticsDeep");

  // Fetch data for overview, top pages, and landing pages
  const overview = useDashboardOverview(
    { ...range, storeId: activeStoreId },
    session,
  );
  // Passing a null session disables these queries entirely for plans
  // without deep analytics — no wasted 403s.
  const deepSession = hasDeepAnalytics ? session : null;
  const topPages = useDashboardTopPages(
    { ...range, limit: 5, storeId: activeStoreId },
    deepSession,
  );
  const landings = useDashboardLandingPages(
    { ...range, limit: 5, storeId: activeStoreId },
    deepSession,
  );
  const sources = useTrafficSources(
    { ...range, limit: 8, storeId: activeStoreId },
    deepSession,
  );
  const funnel = useConversionFunnel(
    { ...range, storeId: activeStoreId },
    deepSession,
  );
  const timeseries = useWebTimeseries(
    { ...range, storeId: activeStoreId },
    session,
  );

  const isLoadingAny = hasDeepAnalytics
    ? overview.isLoading ||
      topPages.isLoading ||
      landings.isLoading ||
      funnel.isLoading ||
      sources.isLoading
    : overview.isLoading;

  // All of these sub-sections are only ever populated by real storefront
  // traffic, so once we know there were zero visits in range there's no
  // point rendering four separate "no data" boxes — one explanation covers
  // all of them.
  const hasTraffic = (overview.data?.visits ?? 0) > 0;

  return (
    <div className="space-y-6">
      {showOverviewCards && (
        <AnalyticsOverviewCards
          data={overview.data ?? null}
          isLoading={overview.isLoading}
          timeseries={timeseries.data ?? null}
        />
      )}

      {!hasDeepAnalytics ? (
        <PlanGate feature="analyticsDeep" featureName="Deep web insights">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <TopPagesCard rows={null} isLoading={false} />
            <LandingPagesCard rows={null} isLoading={false} />
          </div>
        </PlanGate>
      ) : !isLoadingAny && !hasTraffic ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <RowEmptyState
            illustration={<NoPageViewsIllustration className="h-24 w-32" />}
            title="No page views yet"
            description="Once customers start visiting your storefront, top pages and landing pages will show up here."
          />
          <RowEmptyState
            illustration={<NoFunnelDataIllustration className="h-24 w-32" />}
            title="No funnel or traffic data yet"
            description="Conversion funnel and traffic sources fill in once your storefront starts receiving visits."
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <TopPagesCard
                rows={topPages.data ?? null}
                isLoading={topPages.isLoading}
              />
            </div>
            <LandingPagesCard
              rows={landings.data ?? null}
              isLoading={landings.isLoading}
            />
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <ConversionFunnelCard
              data={funnel.data}
              isLoading={funnel.isLoading}
            />
            <TrafficSourcesCard
              data={sources.data}
              isLoading={sources.isLoading}
            />
          </div>
        </>
      )}
    </div>
  );
}

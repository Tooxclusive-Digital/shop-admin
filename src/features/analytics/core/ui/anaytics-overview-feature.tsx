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
}: {
  range: { from: string; to: string; storeId?: string | null };
}) {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();

  // Fetch data for overview, top pages, and landing pages
  const overview = useDashboardOverview(
    { ...range, storeId: activeStoreId },
    session,
  );
  const topPages = useDashboardTopPages(
    { ...range, limit: 5, storeId: activeStoreId },
    session,
  );
  const landings = useDashboardLandingPages(
    { ...range, limit: 5, storeId: activeStoreId },
    session,
  );
  const sources = useTrafficSources(
    { ...range, limit: 8, storeId: activeStoreId },
    session,
  );
  const funnel = useConversionFunnel(
    { ...range, storeId: activeStoreId },
    session,
  );
  const timeseries = useWebTimeseries(
    { ...range, storeId: activeStoreId },
    session,
  );

  const isLoadingAny =
    overview.isLoading ||
    topPages.isLoading ||
    landings.isLoading ||
    funnel.isLoading ||
    sources.isLoading;

  // All of these sub-sections are only ever populated by real storefront
  // traffic, so once we know there were zero visits in range there's no
  // point rendering four separate "no data" boxes — one explanation covers
  // all of them.
  const hasTraffic = (overview.data?.visits ?? 0) > 0;

  return (
    <div className="space-y-6">
      <AnalyticsOverviewCards
        data={overview.data ?? null}
        isLoading={overview.isLoading}
        timeseries={timeseries.data ?? null}
      />

      {!isLoadingAny && !hasTraffic ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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

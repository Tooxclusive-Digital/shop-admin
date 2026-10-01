"use client";

import SalesAnalyticsClient from "./sales-analytics-client";
import * as React from "react";
import { useSession } from "next-auth/react";
import type { DateRange } from "react-day-picker";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  OverviewDateRangePicker,
  OverviewPresetDropdown,
} from "@/shared/ui/overview-date-range-picker";
import {
  Preset,
  usePresetRange,
} from "@/features/analytics/core/hooks/use-preset-range";
import { CompareMode } from "@/features/analytics/extended/types/extended-analytics.type";
import {
  useAbcClassification,
  useExtendedSalesCards,
  useFulfillmentStats,
  useNewVsReturning,
  useSellThrough,
} from "@/features/analytics/extended/hooks/use-extended-analytics";
import { AbcClassificationTable } from "@/features/analytics/extended/ui/abc-classification-table";
import { SellThroughTable } from "@/features/analytics/extended/ui/sell-through-table";
import { NewVsReturningChart } from "@/features/analytics/extended/ui/new-vs-returning-chart";
import { FulfillmentCards } from "@/features/analytics/extended/ui/fulfillment-cards";
import { ExtendedSalesCards } from "@/features/analytics/extended/ui/extended-sales-cards";
import { CommerceOrdersByChannelPie } from "@/features/analytics/overview/ui/commerce-order-by-channel";
import { AnalyticsOverviewFeature } from "@/features/analytics/core/ui/anaytics-overview-feature";
import { FilterChip, FilterChips } from "@/shared/ui/filter-chips";
import PageHeader from "@/shared/ui/page-header";
import { AnalyticsPanel } from "@/features/analytics/core/ui/analytics-panel";

type AnalyticsSection =
  "sales" | "website" | "products" | "customers" | "fulfillment";

const SECTIONS: FilterChip<AnalyticsSection>[] = [
  { value: "sales", label: "Sales" },
  { value: "website", label: "Website" },
  { value: "products", label: "Products" },
  { value: "customers", label: "Customers" },
  { value: "fulfillment", label: "Fulfillment" },
];

export function AnalyticsClient() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const [activeSection, setActiveSection] =
    React.useState<AnalyticsSection>("sales");

  const [preset, setPreset] = React.useState<Preset>("30d");
  const [customRange, setCustomRange] = React.useState<DateRange | undefined>();
  const [calendarOpen, setCalendarOpen] = React.useState(false);

  const extRangeIso = usePresetRange(preset, {
    from: customRange?.from,
    to: customRange?.to,
  });

  const extRange: DateRange = {
    from: extRangeIso.displayFrom
      ? new Date(extRangeIso.displayFrom)
      : undefined,
    to: extRangeIso.displayTo ? new Date(extRangeIso.displayTo) : undefined,
  };

  // Comparison mode was previously user-selectable via CompareModePicker;
  // that control has been removed, so this stays fixed at "mom" (the prior
  // default) rather than left dangling with no way to change it.
  const compareMode: CompareMode = "mom";

  const extFrom = extRangeIso.from;
  const extTo = extRangeIso.to;

  const baseParams = {
    from: extFrom,
    to: extTo,
    storeId: activeStoreId,
    compareMode,
  };

  // SalesAnalyticsClient expects { from, to } as strings
  const commerceRange = { from: extFrom, to: extTo };
  const salesCards = useExtendedSalesCards(baseParams, session);
  const abc = useAbcClassification(baseParams, session);
  const sellThrough = useSellThrough(baseParams, session);
  const newVsRet = useNewVsReturning({ ...baseParams, bucket: "day" }, session);
  const fulfillment = useFulfillmentStats(baseParams, session);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics Overview"
        description="Overview of your store's performance"
        tooltip="Sales, orders, customers and fulfilment for the date range you choose with the picker on the right."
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
          resolvedRange={extRange}
          open={calendarOpen}
          onOpenChange={setCalendarOpen}
        />
      </PageHeader>

      {/* The section switch, with the period every figure below covers.
          Each section used to repeat its own name as a heading under the
          switch that had just named it. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterChips<AnalyticsSection>
          value={activeSection}
          onChange={setActiveSection}
          chips={SECTIONS}
          scrollable
        />
        {/* The dates are already in the picker; this says what the
            trend figures are measured against. */}
        <p className="hidden text-[13px] text-muted-foreground sm:block">
          Trends compare with the period before
        </p>
      </div>

      {activeSection === "sales" && (
        <div className="space-y-6">
          <ExtendedSalesCards
            data={salesCards.data}
            isLoading={salesCards.isLoading}
          />
          <SalesAnalyticsClient
            range={commerceRange}
            showSummary={false}
            showChartAndBreakdowns
            channelPie={
              <CommerceOrdersByChannelPie
                session={session}
                activeStoreId={activeStoreId}
                range={commerceRange}
              />
            }
            recentOrdersLimit={5}
          />
        </div>
      )}

      {activeSection === "website" && (
        <AnalyticsOverviewFeature range={commerceRange} />
      )}

      {activeSection === "products" && (
        <div className="space-y-6">
          <AnalyticsPanel
            title="ABC classification"
            description="A = the products bringing in the top 70% of revenue · B = the next 20% · C = the last 10%"
            flush
          >
            <AbcClassificationTable data={abc.data} isLoading={abc.isLoading} />
          </AnalyticsPanel>
          <AnalyticsPanel
            title="Sell-through rate"
            description="Units sold ÷ (units sold + units still in stock)"
            flush
          >
            <SellThroughTable
              data={sellThrough.data}
              isLoading={sellThrough.isLoading}
            />
          </AnalyticsPanel>
        </div>
      )}

      {activeSection === "customers" && (
        <NewVsReturningChart
          data={newVsRet.data}
          isLoading={newVsRet.isLoading}
        />
      )}

      {activeSection === "fulfillment" && (
        <div className="space-y-3">
          <FulfillmentCards
            data={fulfillment.data}
            isLoading={fulfillment.isLoading}
          />
          <p className="text-[13px] text-muted-foreground">
            Measured from when an order is placed to when it&apos;s marked
            fulfilled.
          </p>
        </div>
      )}
    </div>
  );
}

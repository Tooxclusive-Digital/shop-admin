"use client";

import SalesAnalyticsClient from "./sales-analytics-client";
import * as React from "react";
import { useSession } from "next-auth/react";
import type { DateRange } from "react-day-picker";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  OverviewDateRangePicker,
  OverviewPresetDropdown,
  overviewRangeLabel,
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
import { VatSummaryCards } from "./vat-summary-cards";
import { AccountsReceivableTable } from "./accounts-receivable-table";
import {
  useVatSummary,
  useAccountsReceivable,
} from "@/features/analytics/overview/hooks/use-commerce-overview";

type AnalyticsSection =
  "sales" | "website" | "products" | "customers" | "fulfillment" | "finance";

const SECTIONS: FilterChip<AnalyticsSection>[] = [
  { value: "sales", label: "Sales" },
  { value: "website", label: "Website" },
  { value: "products", label: "Products" },
  { value: "customers", label: "Customers" },
  { value: "fulfillment", label: "Fulfillment" },
  { value: "finance", label: "Finance" },
];

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      {description ? (
        <p className="mb-4 text-xs text-muted-foreground">{description}</p>
      ) : (
        <div className="mb-4" />
      )}
      {children}
    </section>
  );
}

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
    from: extRangeIso.displayFrom ? new Date(extRangeIso.displayFrom) : undefined,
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
  const vat = useVatSummary(
    { from: extFrom, to: extTo, storeId: activeStoreId },
    session,
  );
  // Current-state snapshot: not scoped to the selected range.
  const ar = useAccountsReceivable({ storeId: activeStoreId }, session);

  const rangeLabel = overviewRangeLabel(extRange);

  return (
    <div className="space-y-8">
      {/* ── Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Analytics Overview"
          description="Overview of your store's performance"
        />
        <div className="flex flex-wrap items-center gap-2">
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
        </div>
      </div>

      {/* ── Section tabs ── */}
      <div className="-mx-1 px-1">
        <FilterChips<AnalyticsSection>
          value={activeSection}
          onChange={setActiveSection}
          chips={SECTIONS}
          wrap
        />
      </div>

      <div>
        {activeSection === "sales" && (
          <Section title="Sales">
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
                recentOrdersLimit={9}
              />
            </div>
          </Section>
        )}

        {activeSection === "website" && (
          <Section
            title="Website"
            description={`Storefront traffic, conversion, and top pages for ${rangeLabel}`}
          >
            <AnalyticsOverviewFeature range={commerceRange} />
          </Section>
        )}

        {activeSection === "products" && (
          <Section title="Products">
            <div className="space-y-6">
              <div>
                <h4 className="mb-1 text-sm font-semibold">
                  ABC Classification
                </h4>
                <p className="mb-4 text-xs text-muted-foreground">
                  A = top 70% revenue · B = next 20% · C = bottom 10%
                </p>
                <AbcClassificationTable
                  data={abc.data}
                  isLoading={abc.isLoading}
                />
              </div>
              <div>
                <h4 className="mb-1 text-sm font-semibold">
                  Sell-Through Rate
                </h4>
                <p className="mb-4 text-xs text-muted-foreground">
                  Units sold ÷ (units sold + units available) for {rangeLabel}
                </p>
                <SellThroughTable
                  data={sellThrough.data}
                  isLoading={sellThrough.isLoading}
                />
              </div>
            </div>
          </Section>
        )}

        {activeSection === "customers" && (
          <Section
            title="Customers"
            description={`Customer acquisition and retention for ${rangeLabel}`}
          >
            <NewVsReturningChart
              data={newVsRet.data}
              isLoading={newVsRet.isLoading}
            />
          </Section>
        )}

        {activeSection === "fulfillment" && (
          <Section
            title="Fulfillment"
            description={`Based on time between order placed and status reaching fulfilled for ${rangeLabel}`}
          >
            <FulfillmentCards
              data={fulfillment.data}
              isLoading={fulfillment.isLoading}
            />
          </Section>
        )}

        {activeSection === "finance" && (
          <div className="space-y-20">
            <Section
              title="VAT"
              description={`VAT on invoices issued in ${rangeLabel}. Based on issue date — the tax point — so it will not match Gross Sales, which counts fulfilled orders.`}
            >
              <VatSummaryCards data={vat.data} isLoading={vat.isLoading} />
            </Section>

            <Section
              title="Accounts Receivable"
              description="Outstanding customer balances as of now. Not affected by the selected date range."
            >
              <AccountsReceivableTable
                data={ar.data}
                isLoading={ar.isLoading}
              />
            </Section>
          </div>
        )}
      </div>
    </div>
  );
}

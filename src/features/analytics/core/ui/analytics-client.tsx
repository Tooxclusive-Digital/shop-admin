"use client";

import SalesAnalyticsClient from "./sales-analytics-client";
import * as React from "react";
import { useSession } from "next-auth/react";
import { format, subDays } from "date-fns";
import type { DateRange } from "react-day-picker";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { DateRangePicker } from "@/shared/ui/date-range-picker";
import { CompareModePicker } from "@/shared/ui/compare-mode-picker";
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
import { FilterChip, FilterChips } from "@/shared/ui/filter-chips";
import PageHeader from "@/shared/ui/page-header";
import { usePersistedState } from "../hooks/use-persisted-state";
import { VatSummaryCards } from "./vat-summary-cards";
import { AccountsReceivableTable } from "./accounts-receivable-table";
import {
  useVatSummary,
  useAccountsReceivable,
} from "@/features/analytics/overview/hooks/use-commerce-overview";

type AnalyticsSection =
  "sales" | "products" | "customers" | "fulfillment" | "finance";

const SECTIONS: FilterChip<AnalyticsSection>[] = [
  { value: "sales", label: "Sales" },
  { value: "products", label: "Products" },
  { value: "customers", label: "Customers" },
  { value: "fulfillment", label: "Fulfillment" },
  { value: "finance", label: "Finance" },
];

function toIso(d: Date) {
  return d.toISOString();
}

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

  const [extRange, setExtRange] = React.useState<DateRange>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  const [compareMode, setCompareMode] = usePersistedState<CompareMode>(
    "analytics:compare-mode",
    "mom",
  );

  const [customCompareRange, setCustomCompareRange] = React.useState<
    DateRange | undefined
  >(undefined);

  const extFrom = extRange.from ? toIso(extRange.from) : "";
  const extTo = extRange.to ? toIso(extRange.to) : "";

  const baseParams = {
    from: extFrom,
    to: extTo,
    storeId: activeStoreId,
    compareMode,
    compareFrom:
      compareMode === "custom" && customCompareRange?.from
        ? toIso(customCompareRange.from)
        : undefined,
    compareTo:
      compareMode === "custom" && customCompareRange?.to
        ? toIso(customCompareRange.to)
        : undefined,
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

  const rangeLabel =
    extRange.from && extRange.to
      ? `${format(extRange.from, "MMM d")} – ${format(extRange.to, "MMM d, yyyy")}`
      : "Select range";

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Analytics Overview"
          description="Overview of your store's performance"
        />
        <div className="flex flex-wrap items-center gap-2">
          <DateRangePicker
            value={extRange}
            onChange={(r) => r && setExtRange(r)}
            placeholder="Select range"
            className="h-8"
          />
          <CompareModePicker
            value={compareMode}
            onChange={setCompareMode}
            customRange={customCompareRange}
            onCustomRangeChange={setCustomCompareRange}
          />
        </div>
      </div>

      {/* ── Section tabs ── */}
      <div className="-mx-1 px-1 py-2">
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
                recentOrdersLimit={5}
              />
            </div>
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
          <div className="space-y-8">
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

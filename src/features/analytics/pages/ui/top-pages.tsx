// src/features/analytics/overview/ui/analytics-top-pages-table.tsx
"use client";

import { Eye } from "lucide-react";
import { DataTable } from "@/shared/ui/data-table";
import { Skeleton } from "@/shared/ui/skeleton";
import { topPagesColumns } from "./top-pages-columns";
import { TopPagesMobileRow } from "./top-pages-mobile-row";
import { useSession } from "next-auth/react";
import { useDashboardTopPages } from "../../core/hooks/use-dashboard-overview";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { ChartPreset, useChartRange } from "../../core/hooks/use-preset-range";

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/shared/ui/select";
import PageHeader from "@/shared/ui/page-header";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

export function AnalyticsTopPagesTable() {
  const [preset, setChartPreset] = usePersistedState<ChartPreset>(
    "analytics:chart-preset",
    "30d",
  );

  const range = useChartRange(preset);
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();

  const { data, isLoading } = useDashboardTopPages(
    { ...range, limit: 50, storeId: activeStoreId },
    session,
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Top pages"
        description="View the most visited pages on your site and their performance metrics."
        tooltip="Your most viewed pages for the range you pick. A view counts every time a page loads, so one shopper can add several."
      >
        <Select value={preset} onValueChange={(v) => setChartPreset(v as ChartPreset)}>
          <SelectTrigger
            className="ml-auto hidden w-40 rounded-lg sm:flex"
            aria-label="Select range"
          >
            <SelectValue />
          </SelectTrigger>

          <SelectContent align="end" className="rounded-xl">
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="1y">Last 12 months</SelectItem>
          </SelectContent>
        </Select>
      </PageHeader>

      {isLoading ? (
        <Skeleton className="h-72 w-full rounded-md" />
      ) : (
        <DataTable
          columns={topPagesColumns}
          data={data ?? []}
          filterKey="title"
          filterPlaceholder="Search by page title or path…"
          showSearch={false}
          disableRowSelection
          mobileRow={TopPagesMobileRow}
          emptyState={{
            icon: <Eye />,
            title: "No page view data for this range",
            description: "Try a wider date range once you have more traffic.",
          }}
        />
      )}
    </div>
  );
}

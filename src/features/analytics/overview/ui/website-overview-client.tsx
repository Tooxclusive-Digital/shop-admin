"use client";

import * as React from "react";
import { subDays } from "date-fns";
import type { DateRange } from "react-day-picker";
import { DateRangePicker } from "@/shared/ui/date-range-picker";
import PageHeader from "@/shared/ui/page-header";
import { AnalyticsOverviewFeature } from "@/features/analytics/core/ui/anaytics-overview-feature";

function toIso(d: Date) {
  return d.toISOString();
}

// Dashboard homepage overview — website/traffic analytics only (visits,
// conversion, top pages, traffic sources). Not gated by analytics.read
// since it carries no revenue/financial figures, unlike the money-related
// Sales section on /analytics.
export function WebsiteOverviewClient() {
  const [range, setRange] = React.useState<DateRange>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  const commerceRange = {
    from: range.from ? toIso(range.from) : "",
    to: range.to ? toIso(range.to) : "",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Overview"
          description="Visits, conversion, and traffic sources for your store"
        />
        <DateRangePicker
          value={range}
          onChange={(r) => r && setRange(r)}
          placeholder="Select range"
          className="h-8"
        />
      </div>

      <AnalyticsOverviewFeature range={commerceRange} />
    </div>
  );
}

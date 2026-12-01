"use client";

import { useState, type ReactNode } from "react";
import { PiFunnel } from "react-icons/pi";
import { Button } from "@/shared/ui/button";
import {
  OverviewDateRangePicker,
  OverviewPresetDropdown,
} from "@/shared/ui/overview-date-range-picker";
import type { Preset } from "@/features/analytics/core/hooks/use-preset-range";
import type { DateRange } from "react-day-picker";

/**
 * The filter bar every report page shares.
 *
 * One component rather than each page composing its own controls: the
 * bar is the part a merchant learns once and then expects everywhere,
 * and it is where reports most easily drift apart.
 *
 * Run is explicit rather than filtering as you type. Changing a range
 * should not fire a query on every keystroke, and an explicit Run makes
 * it obvious the table below is showing the filters as they were when it
 * last ran.
 */
export function ReportFilterBar({
  preset,
  onPresetChange,
  customRange,
  onCustomRangeChange,
  resolvedRange,
  onRun,
  isRunning,
  children,
}: {
  preset: Preset;
  onPresetChange: (p: Preset) => void;
  customRange?: DateRange;
  onCustomRangeChange: (range: DateRange | undefined) => void;
  resolvedRange: DateRange;
  onRun: () => void;
  isRunning?: boolean;
  /** A report's own filters (its location), beside the dates. */
  children?: ReactNode;
}) {
  const [calendarOpen, setCalendarOpen] = useState(false);

  // A custom preset with no range chosen yet has nothing to query.
  const customIncomplete =
    preset === "custom" && (!customRange?.from || !customRange?.to);

  return (
    <div className="flex flex-wrap items-end gap-3 border-b pb-4">
      <span className="flex items-center gap-1.5 pb-2 text-xs text-muted-foreground">
        <PiFunnel className="size-4" aria-hidden />
        Filters
      </span>

      {/* The dashboard's own picker, not a bespoke one: presets, the
          calendar and the custom range are already solved there, and a
          second implementation would drift from what merchants have
          already learned on Analytics. */}
      <div className="flex items-end gap-2">
        <OverviewPresetDropdown
          preset={preset}
          onPresetChange={onPresetChange}
          onRequestCalendar={() => setCalendarOpen(true)}
        />
        <OverviewDateRangePicker
          preset={preset}
          onPresetChange={onPresetChange}
          customRange={customRange}
          onCustomRangeChange={onCustomRangeChange}
          resolvedRange={resolvedRange}
          open={calendarOpen}
          onOpenChange={setCalendarOpen}
        />
      </div>

      {children}

      {/* Sits directly beside the date controls rather than pushed to
          the far edge: Run acts on the dates next to it, so the two read
          as one gesture. Export lives in the page header instead. */}
      {/* size="sm" is h-8, matching the date pickers exactly so the row
          sits on one line. */}
      <Button
        size="sm"
        onClick={onRun}
        disabled={isRunning || customIncomplete}
      >
        {isRunning ? "Running…" : "Run report"}
      </Button>
    </div>
  );
}

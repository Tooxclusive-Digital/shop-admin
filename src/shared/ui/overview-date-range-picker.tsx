// src/shared/ui/overview-date-range-picker.tsx
"use client";

import * as React from "react";
import { format, isSameDay, isSameYear } from "date-fns";
import { CalendarIcon, ChevronDown } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";
import { Calendar } from "@/shared/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Button } from "@/shared/ui/button";
import type { Preset } from "@/features/analytics/core/hooks/use-preset-range";

const PRESET_OPTIONS: { value: Exclude<Preset, "custom">; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "thisMonth", label: "This month" },
  { value: "lastMonth", label: "Last month" },
];

export function overviewPresetLabel(preset: Preset) {
  if (preset === "custom") return "Own interval";
  return PRESET_OPTIONS.find((o) => o.value === preset)?.label ?? "Select range";
}

/** "23 Nov – 22 Dec 2026": the first date's year shows only if it differs. */
function rangeLabel(from: Date, to: Date) {
  const end = format(to, "d MMM yyyy");
  if (isSameDay(from, to)) return end;
  return `${format(from, isSameYear(from, to) ? "d MMM" : "d MMM yyyy")} – ${end}`;
}

/** Always show the actual resolved dates on the trigger, not the preset name. */
export function overviewRangeLabel(range?: DateRange) {
  if (range?.from && range?.to) {
    return rangeLabel(range.from, range.to);
  }
  return "Select range";
}

/**
 * Standalone "Today / Yesterday / … / Own interval" quick-pick dropdown —
 * the same preset list as OverviewDateRangePicker's left column, but as its
 * own simple trigger with no calendar. Sits alongside the date-range
 * picker; picking "Own interval" here just switches the shared preset to
 * "custom" so the calendar picker becomes the place to actually choose the
 * dates.
 */
export function OverviewPresetDropdown({
  preset,
  onPresetChange,
  onRequestCalendar,
  className,
}: {
  preset: Preset;
  onPresetChange: (p: Preset) => void;
  /** Fired when "Own interval" is picked — opens the neighboring calendar picker. */
  onRequestCalendar?: () => void;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "bg-background text-foreground",
            "border border-input rounded-md shadow-xs",
            "flex items-center gap-1.5 px-3 h-9 text-sm whitespace-nowrap",
            "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:border-ring",
            className,
          )}
        >
          <span>{overviewPresetLabel(preset)}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>

      <PopoverContent className="w-40 p-1" align="start">
        {PRESET_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => {
              onPresetChange(opt.value);
              setOpen(false);
            }}
            className={cn(
              "w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted",
              preset === opt.value && "bg-primary/10 font-medium text-primary",
            )}
          >
            {opt.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            onPresetChange("custom");
            setOpen(false);
            onRequestCalendar?.();
          }}
          className={cn(
            "w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted",
            preset === "custom" && "bg-primary/10 font-medium text-primary",
          )}
        >
          Own interval
        </button>
      </PopoverContent>
    </Popover>
  );
}

export function OverviewDateRangePicker({
  preset,
  onPresetChange,
  customRange,
  onCustomRangeChange,
  resolvedRange,
  open: openProp,
  onOpenChange,
  className,
}: {
  preset: Preset;
  onPresetChange: (p: Preset) => void;
  customRange?: DateRange;
  onCustomRangeChange: (range: DateRange | undefined) => void;
  /** The actual from/to dates the current preset (or custom range) resolves to. */
  resolvedRange: DateRange;
  /** Controlled open state — lets a neighboring control (e.g. a preset
   * dropdown's "Own interval" option) open this calendar. Falls back to
   * internal state when omitted. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const open = openProp ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  // Draft range so picking dates doesn't apply until "Apply" is pressed —
  // matches the reference picker (Cancel discards, Apply commits).
  const [draftRange, setDraftRange] = React.useState<DateRange | undefined>(
    customRange ?? resolvedRange,
  );

  React.useEffect(() => {
    if (open) setDraftRange(customRange ?? resolvedRange);
  }, [open, customRange, resolvedRange]);

  const label = overviewRangeLabel(resolvedRange);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "bg-background text-foreground",
            "border border-input rounded-md shadow-xs",
            "flex items-center gap-2 px-3 h-9 text-sm whitespace-nowrap",
            "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:border-ring",
            "transition-[color,box-shadow]",
            className,
          )}
        >
          <CalendarIcon className="h-4 w-4 shrink-0 opacity-50" />
          <span>{label}</span>
        </button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="end">
        <div className="flex">
          <div className="flex w-40 flex-col border-r p-1">
            {PRESET_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onPresetChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "rounded-md px-3 py-2 text-left text-sm hover:bg-muted",
                  preset === opt.value && "bg-primary/10 font-medium text-primary",
                )}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onPresetChange("custom")}
              className={cn(
                "rounded-md px-3 py-2 text-left text-sm hover:bg-muted",
                preset === "custom" && "bg-primary/10 font-medium text-primary",
              )}
            >
              Own interval
            </button>
          </div>

          <div className="flex flex-col">
            <Calendar
              initialFocus
              mode="range"
              defaultMonth={draftRange?.from ?? customRange?.from}
              selected={draftRange}
              onSelect={setDraftRange}
              numberOfMonths={2}
            />
            <div className="flex items-center justify-between gap-2 border-t p-3">
              <span className="text-xs text-muted-foreground">
                {draftRange?.from
                  ? draftRange.to
                    ? rangeLabel(draftRange.from, draftRange.to)
                    : format(draftRange.from, "d MMM yyyy")
                  : "Pick a date range"}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDraftRange(customRange ?? resolvedRange);
                    setOpen(false);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={!draftRange?.from || !draftRange?.to}
                  onClick={() => {
                    onCustomRangeChange(draftRange);
                    onPresetChange("custom");
                    setOpen(false);
                  }}
                >
                  Apply
                </Button>
              </div>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

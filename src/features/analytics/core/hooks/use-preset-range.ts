// src/features/analytics/commerce/hooks/use-date-presets.ts
"use client";

import { useMemo } from "react";

export type Preset =
  | "today"
  | "yesterday"
  | "7d"
  | "30d"
  | "thisMonth"
  | "lastMonth"
  | "custom";
export type ChartPreset = "today" | "7d" | "30d" | "1y";

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, days: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

function addYears(d: Date, years: number) {
  const x = new Date(d);
  x.setFullYear(x.getFullYear() + years);
  return x;
}

function startOfMonth(d: Date) {
  return startOfDay(new Date(d.getFullYear(), d.getMonth(), 1));
}

function endOfMonth(d: Date) {
  // day 0 of next month = last day of this month
  return startOfDay(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

export function usePresetRange(
  preset: Preset,
  customRange?: { from?: Date; to?: Date },
) {
  return useMemo(() => {
    const now = new Date();

    let from: Date;
    let to: Date;
    // `to` is an exclusive upper bound for day-aligned presets (the query
    // should not include the following day). For display, that reads as
    // spanning into the next day — e.g. "last month" would show
    // 01.07–01.08 instead of 01.07–31.07 — so we also track an inclusive
    // display date (one day earlier) for those presets specifically.
    let displayTo: Date;

    if (preset === "today") {
      from = startOfDay(now);
      to = startOfDay(addDays(now, 1)); // ✅ tomorrow 00:00 (exclusive)
      displayTo = startOfDay(now);
    } else if (preset === "yesterday") {
      from = startOfDay(addDays(now, -1));
      to = startOfDay(now); // exclusive upper bound = today 00:00
      displayTo = from;
    } else if (preset === "7d") {
      from = startOfDay(addDays(now, -6));
      to = now; // keep "up to now" for rolling ranges
      displayTo = to;
    } else if (preset === "30d") {
      from = startOfDay(addDays(now, -29));
      to = now;
      displayTo = to;
    } else if (preset === "thisMonth") {
      from = startOfMonth(now);
      to = now;
      displayTo = to;
    } else if (preset === "lastMonth") {
      const lastMonthAnchor = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      from = startOfMonth(lastMonthAnchor);
      to = startOfDay(addDays(endOfMonth(lastMonthAnchor), 1)); // exclusive
      displayTo = endOfMonth(lastMonthAnchor);
    } else {
      // custom
      from = customRange?.from ? startOfDay(customRange.from) : startOfDay(now);
      to = customRange?.to
        ? startOfDay(addDays(customRange.to, 1)) // exclusive upper bound
        : now;
      displayTo = customRange?.to ? startOfDay(customRange.to) : to;
    }

    return {
      from: from.toISOString(),
      to: to.toISOString(),
      displayFrom: from.toISOString(),
      displayTo: displayTo.toISOString(),
    };
  }, [preset, customRange?.from, customRange?.to]);
}

export function useChartRange(preset: ChartPreset) {
  return useMemo(() => {
    const now = new Date();

    let from: Date;
    let to: Date;

    if (preset === "today") {
      from = startOfDay(now);
      to = startOfDay(addDays(now, 1)); // ✅ tomorrow 00:00 (exclusive)
    } else if (preset === "1y") {
      from = startOfDay(addYears(now, -1));
      to = now;
    } else if (preset === "30d") {
      from = startOfDay(addDays(now, -29));
      to = now;
    } else {
      // 7d
      from = startOfDay(addDays(now, -6));
      to = now;
    }

    return { from: from.toISOString(), to: to.toISOString() };
  }, [preset]);
}

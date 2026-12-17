import { format, subDays } from "date-fns";

/** The Wallet page's date range, shared by its Local and International tabs. */
export type RangeDays = "30" | "90" | "365";

export const RANGE_LABEL: Record<RangeDays, string> = {
  "30": "Last 30 days",
  "90": "Last 90 days",
  "365": "Last 12 months",
};

export type DateRange = { from: string; to: string };

const DAY = "yyyy-MM-dd";

export function rangeFor(days: RangeDays, today = new Date()): DateRange {
  return {
    from: format(subDays(today, Number(days)), DAY),
    to: format(today, DAY),
  };
}

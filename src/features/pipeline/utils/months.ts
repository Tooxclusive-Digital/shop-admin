import { lagosToday } from "./follow-up-dates";

/** Months as YYYY-MM, in Lagos, as the board's month filter takes them. */

export const ALL_MONTHS = "all";

export function thisMonth(): string {
  return lagosToday().slice(0, 7);
}

/** The month n months after (or, negative, before) a YYYY-MM month. */
export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const i = y * 12 + (m - 1) + n;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
}

/** "October 2026", or "Oct 2026" when short. */
export function monthLabel(month: string, short = false): string {
  return new Date(`${month}-15T12:00:00Z`).toLocaleDateString("en-GB", {
    month: short ? "short" : "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "October". */
export function monthName(month: string): string {
  return new Date(`${month}-15T12:00:00Z`).toLocaleDateString("en-GB", {
    month: "long",
    timeZone: "UTC",
  });
}

/** The last day of a YYYY-MM month, as YYYY-MM-DD. */
export function lastDayOf(month: string): string {
  const [y, m] = month.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${month}-${String(days).padStart(2, "0")}`;
}

export function isMonth(value: string | null): value is string {
  return !!value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

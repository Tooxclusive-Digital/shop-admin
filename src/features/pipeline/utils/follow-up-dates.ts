/**
 * Follow-ups are due on a Lagos day, stored as that day's midnight
 * (+01:00, no daylight saving). The backend decides; these mirror it so
 * the board can say "Today" or "2 days overdue" without a round trip.
 */
const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function lagosToday(now: Date = new Date()): string {
  return new Date(now.getTime() + LAGOS_OFFSET_MS).toISOString().slice(0, 10);
}

export function lagosDayOf(at: string | Date): string {
  return lagosToday(new Date(at));
}

export function addDays(day: string, days: number): string {
  const at = new Date(`${day}T00:00:00Z`).getTime() + days * DAY_MS;
  return new Date(at).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round(
    (new Date(`${to}T00:00:00Z`).getTime() -
      new Date(`${from}T00:00:00Z`).getTime()) /
      DAY_MS,
  );
}

/** "Thu 15 Oct", or with the year when it isn't this one. */
export function formatDay(day: string, today = lagosToday()): string {
  const d = new Date(`${day}T12:00:00Z`);
  const sameYear = day.slice(0, 4) === today.slice(0, 4);
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: "UTC",
  });
}

/** "15 Oct" — for needed-by dates, where the weekday is noise. */
export function formatShortDay(day: string, today = lagosToday()): string {
  const d = new Date(`${day}T12:00:00Z`);
  const sameYear = day.slice(0, 4) === today.slice(0, 4);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: "UTC",
  });
}

export type FollowUpState =
  | { kind: "overdue"; label: string; day: string }
  | { kind: "today"; label: string; day: string }
  | { kind: "upcoming"; label: string; day: string };

export function followUpState(
  at: string | null | undefined,
  today = lagosToday(),
): FollowUpState | null {
  if (!at) return null;
  const day = lagosDayOf(at);
  const diff = daysBetween(today, day);
  if (diff < 0) {
    const n = -diff;
    return {
      kind: "overdue",
      day,
      label: `${n} ${n === 1 ? "day" : "days"} overdue`,
    };
  }
  if (diff === 0) return { kind: "today", day, label: "Today" };
  if (diff === 1) return { kind: "upcoming", day, label: "Tomorrow" };
  return { kind: "upcoming", day, label: formatDay(day, today) };
}

/** Whole days since a moment, for "days in stage". */
export function daysSince(at: string, today = lagosToday()): number {
  return Math.max(0, daysBetween(lagosDayOf(at), today));
}

/** The next weekday-ish snooze choices, from today. */
export function snoozeChoices(today = lagosToday()) {
  return [
    { label: "Tomorrow", day: addDays(today, 1) },
    { label: "In 3 days", day: addDays(today, 3) },
    { label: "Next week", day: addDays(today, 7) },
  ];
}

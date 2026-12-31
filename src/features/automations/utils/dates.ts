import {
  addDays,
  daysSince,
  formatDay,
  lagosDayOf,
  lagosToday,
} from "@/features/pipeline/utils/follow-up-dates";

function timeOf(at: string) {
  return new Date(at).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  });
}

/** "Today", "Yesterday", "Mon 28 Dec". */
export function dayName(day: string, today = lagosToday()) {
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  return formatDay(day, today);
}

/** Beside an automation's last result: "10:20", "Yesterday", "Mon 28 Dec". */
export function shortWhen(at: string) {
  const day = lagosDayOf(at);
  return day === lagosToday() ? timeOf(at) : dayName(day);
}

/** "Today, 08:30", "Mon 28 Dec, 16:10". */
export function longWhen(at: string) {
  return `${dayName(lagosDayOf(at))}, ${timeOf(at)}`;
}

export { timeOf };

/** "waiting 9 days", "asked yesterday". */
export function ago(at: string) {
  const n = daysSince(at);
  return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`;
}

export function forDays(at: string) {
  const n = Math.max(1, daysSince(at));
  return n === 1 ? "1 day" : `${n} days`;
}

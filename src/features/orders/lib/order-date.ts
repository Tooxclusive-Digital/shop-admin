/**
 * An order's date the way a merchant scanning the list thinks of it:
 * "Today at 6:29 pm", "Yesterday at 5:18 pm", "Saturday at 4:41 pm" for
 * the past week, then "Oct 25 at 3:12 pm" and, from earlier years,
 * "Oct 25, 2025 at 3:12 pm". In the browser's own time zone; day/month
 * order follows its locale ("25 Oct" in en-GB).
 */
export function formatOrderDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const now = new Date();
  // 12-hour whatever the locale ("6:29 pm"), as merchants read times.
  const time = date
    .toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toLowerCase();

  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const daysAgo = Math.round(
    (startOfDay(now) - startOfDay(date)) / 86_400_000,
  );

  if (daysAgo === 0) return `Today at ${time}`;
  if (daysAgo === 1) return `Yesterday at ${time}`;
  if (daysAgo > 1 && daysAgo < 7) {
    const weekday = date.toLocaleDateString(undefined, { weekday: "long" });
    return `${weekday} at ${time}`;
  }

  const day = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
  return `${day} at ${time}`;
}

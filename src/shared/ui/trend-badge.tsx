import { ArrowUpRight, ArrowDownRight } from "lucide-react";

function fmtPctSigned(p: number | null) {
  if (p === null) return "—";
  const pct = p * 100;
  const sign = pct > 0 ? "+" : "";
  if (Math.abs(pct) >= 100) return `${sign}99%+`;
  return `${sign}${pct.toFixed(1)}%`;
}

/**
 * Shared up/down percentage-change indicator for dashboard stat cards.
 * Negative changes render in a neutral gray, not red — a dip in orders or
 * revenue is normal fluctuation, not something that should read as an
 * alarm to the merchant. Only genuinely positive changes get color
 * (emerald), or the inverse when `invertGood` is set (e.g. a drop in
 * discounts or refund rate is the good outcome).
 */
export function TrendBadge({
  pct,
  invertGood,
  size = "md",
  onColor,
}: {
  pct: number | null;
  invertGood?: boolean;
  size?: "sm" | "md";
  /** On a coloured surface (e.g. a brand-blue card), where emerald and
   * grey both lose contrast: a light pill instead, the same either way. */
  onColor?: boolean;
}) {
  if (pct === null) {
    return <span className="text-xs text-muted-foreground" />;
  }

  const good = invertGood ? pct < 0 : pct > 0;
  const isZero = pct === 0;
  const cls = onColor
    ? "rounded-full bg-white/15 px-2 py-0.5 text-white"
    : isZero || !good
      ? "text-muted-foreground"
      : "text-emerald-600 dark:text-emerald-400";

  const iconClass = size === "sm" ? "h-3 w-3" : "h-4 w-4";
  const textClass = size === "sm" ? "text-[11px]" : "text-xs";
  const gapClass = size === "sm" ? "gap-0.5" : "gap-1";

  return (
    <div
      className={`flex items-center ${gapClass} ${textClass} font-semibold tabular-nums ${cls}`}
    >
      {/* The arrow shows which way the figure moved; the colour says
          whether that's good. A falling bounce or refund rate is good, so
          it's a down arrow in green, not an up arrow beside a minus. */}
      {isZero ? null : pct > 0 ? (
        <ArrowUpRight className={iconClass} />
      ) : (
        <ArrowDownRight className={iconClass} />
      )}
      <span>{fmtPctSigned(pct)}</span>
    </div>
  );
}

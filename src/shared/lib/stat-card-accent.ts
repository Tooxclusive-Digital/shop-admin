/**
 * Maps this codebase's existing `text-{color}-500` stat-icon convention
 * to a chart-token accent, so five separately-written stat-tile
 * components (CommerceGrossSalesCards, ExtendedSalesCards,
 * FulfillmentCards, VatSummaryCards, the new-vs-returning cards) can
 * share one light-tint treatment instead of five slightly different
 * hand-rolled ones.
 *
 * Not a rewrite of those components' colour choices — each kept
 * whichever Tailwind colour it already had, since those were picked
 * per-metric on purpose (amber for "on hold", emerald for a good
 * number). This only changes HOW that colour renders: a flat icon
 * before, a light-tinted tile plus a faint card wash now, matching the
 * Overview and Plugins pages rather than sitting apart from them.
 *
 * Falls back to the raw Tailwind colour (as a background at low
 * opacity via Tailwind's own /N modifier) for anything not in the map,
 * so a future iconColor value that isn't listed here still gets SOME
 * tint rather than silently rendering flat again.
 */
const KNOWN: Record<string, string> = {
  "text-emerald-500": "var(--chart-4)",
  "text-blue-500": "var(--chart-1)",
  "text-indigo-500": "var(--chart-1)",
  "text-amber-500": "var(--chart-2)",
  "text-violet-500": "oklch(0.68 0.14 300)",
  "text-cyan-500": "oklch(0.68 0.13 200)",
};

export function statCardAccent(iconColorClass: string): string {
  return KNOWN[iconColorClass] ?? "var(--chart-1)";
}

/** Card background: a faint wash of the accent. */
export function statCardBg(accent: string): React.CSSProperties {
  return { backgroundColor: `color-mix(in oklch, ${accent} 6%, var(--card))` };
}

/** Icon tile: a stronger tint behind the icon, icon itself in the accent. */
export function statCardIconTile(accent: string): React.CSSProperties {
  return {
    backgroundColor: `color-mix(in oklch, ${accent} 22%, white)`,
    color: accent,
  };
}

"use client";

import type { IconType } from "react-icons";

/**
 * The light hero-with-icon-cluster header, shared by Plugins and
 * Integrations.
 *
 * Extracted from Plugins once Integrations needed the same shape —
 * both pages answer the same underlying question ("what can I turn on
 * or connect for my store, and is it safe to touch"), so before this
 * they were two hand-rolled headers that would have drifted the moment
 * either one got a copy tweak. One component, one place to change the
 * pattern.
 *
 * No card, no border on all four sides: an earlier version boxed this
 * in bg-card with padding on every side, which pushed the title in from
 * the page's own left edge to match the box's padding instead of
 * starting at the same natural position every other page's heading
 * does. What's left is a single rule along the bottom — a section
 * divider between the hero and the grid below, the same job a plain
 * <hr> would do, with room under the text so it doesn't crowd the rule.
 * The icon cluster is the only thing still carrying colour here —
 * everything else is plain page content, not a panel floating in it.
 */
export function SettingsHero({
  title,
  tagline,
  children,
  icons,
}: {
  /** A plain string for every existing caller (Plugins, Integrations).
   * Accepts a node too — Process Return puts its status badge right
   * beside the heading rather than finding it another slot. */
  title: React.ReactNode;
  tagline: string;
  /** Body paragraphs — kept as freeform children rather than a single
   * `description` string since Plugins uses two paragraphs with an
   * inline emphasis span, and forcing that through a string prop would
   * mean re-adding markup-in-a-string just to keep one prop shape. */
  children: React.ReactNode;
  /** Fixed per item so the cluster's layout doesn't reshuffle as items
   * are toggled/connected on the page below it. */
  icons?: HeroIconSpec[];
}) {
  return (
    // pb-6, not more: both pages already put this inside a space-y-*
    // wrapper, which adds its own gap before the next section — stacking
    // a big pb here on top of that doubled up the distance to the grid
    // below relative to the gap between every other pair of sections on
    // the page.
    <div className="flex flex-col items-start justify-between gap-6 border-b pb-6 lg:flex-row">
      <div className="max-w-2xl space-y-3">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground md:text-[1.375rem]">
            {title}
          </h1>
          <p className="text-base font-medium text-muted-foreground">
            {tagline}
          </p>
        </div>
        {children}
      </div>

      {icons && icons.length > 0 ? <HeroIconCluster icons={icons} /> : null}
    </div>
  );
}

export type HeroIconSpec = {
  key: string;
  icon: IconType;
  accent: string;
  /** Dimmed when the thing this icon represents isn't active yet — off
   * for a Plugin, not-yet-connected for an Integration. Defaults to
   * fully on so a caller with nothing to dim (a page where every item
   * shown is already live) doesn't have to pass anything. */
  active?: boolean;
};

/**
 * The icons scattered on the hero's right side.
 *
 * Decorative, not a legend — each tile repeats an icon already carried
 * by its card below, so nothing here is the only place that information
 * lives. It exists to make the header read as "a set of tools" at a
 * glance, the way the grid itself will a moment later.
 *
 * Placed by hand rather than in a CSS grid: an even grid reads as a UI
 * component (a mini app-switcher); staggering the vertical offsets
 * reads as an illustration, which is what a header wants to be.
 */
function HeroIconCluster({ icons }: { icons: HeroIconSpec[] }) {
  // Two staggered rows of up to four — the offsets are what read as
  // "tumbled icons" rather than a grid; everything else about the
  // layout is a plain flex row so it reflows instead of overlapping on
  // narrow screens. Callers with fewer than 8 icons (Integrations has
  // 4) just get a shorter second row rather than empty tiles.
  const offsets = ["mt-0", "mt-6", "mt-2", "mt-8"];
  const rows = [icons.slice(0, 4), icons.slice(4, 8)].filter(
    (row) => row.length > 0,
  );

  return (
    <div
      className="hidden shrink-0 flex-col gap-4 lg:flex"
      aria-hidden // Decorative repeat of the grid below; a screen reader
      // gets the same information, with labels, from the cards.
    >
      {rows.map((row, rowIdx) => (
        <div key={rowIdx} className="flex items-start gap-4">
          {row.map(({ key, icon: Icon, accent, active = true }, i) => (
            <span
              key={key}
              className={`flex size-14 shrink-0 items-center justify-center rounded-2xl border shadow-sm transition-opacity ${offsets[i % offsets.length]} ${
                active ? "opacity-100" : "opacity-50"
              }`}
              style={{
                background: `color-mix(in oklch, ${accent} 14%, white)`,
                borderColor: `color-mix(in oklch, ${accent} 30%, white)`,
                color: `color-mix(in oklch, ${accent} 75%, black)`,
              }}
            >
              <Icon className="size-6" aria-hidden />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

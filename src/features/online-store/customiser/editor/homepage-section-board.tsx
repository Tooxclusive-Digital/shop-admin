/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { LabeledInput, LabeledSwitch } from "../helpers/helpers";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

/**
 * Form editors for the homepage rail sections (latestProducts,
 * onSaleProducts, bestSellersProducts). Reordering happens with the
 * up/down arrows on each active row, which swap positions directly in the
 * sections array — the live storefront renders sections in that order.
 */

export type RailKind =
  "latestProducts" | "onSaleProducts" | "bestSellersProducts";

export const RAIL_TYPES: RailKind[] = [
  "latestProducts",
  "onSaleProducts",
  "bestSellersProducts",
];

export const RAIL_META: Record<
  RailKind,
  { title: string; description: string; defaultTitle: string; accent: string }
> = {
  latestProducts: {
    title: "New arrivals",
    description: "Your newest products show here by themselves.",
    defaultTitle: "The Latest",
    accent: "border-l-amber-400",
  },
  onSaleProducts: {
    title: "On sale",
    description: "Products with a lower price show here by themselves.",
    defaultTitle: "Deals & Discounts",
    accent: "border-l-rose-400",
  },
  bestSellersProducts: {
    title: "Best sellers",
    description: "Your most sold products show here by themselves.",
    defaultTitle: "Best Sellers",
    accent: "border-l-emerald-400",
  },
};

type BoardItem = {
  kind: RailKind;
  enabled: boolean;
  title: string;
  subtitle: string;
  limit: number;
};

export function HomepageSectionBoard({
  sections,
  draftBySections,
  onDraftChange,
  autosaveSections,
}: {
  sections: any[];
  draftBySections: Record<
    string,
    { enabled?: boolean; title?: string; subtitle?: string; limit?: number }
  >;
  onDraftChange: (
    kind: RailKind,
    patch: {
      enabled?: boolean;
      title?: string;
      subtitle?: string;
      limit?: number;
    },
  ) => void;
  autosaveSections: (next: any[], opts?: { debounceMs?: number }) => void;
}) {
  const railKindsInOrder = sections
    .map((s) => s?.type)
    .filter((t): t is RailKind => t in RAIL_META);

  const [flashKind, setFlashKind] = React.useState<RailKind | null>(null);

  if (railKindsInOrder.length === 0) return null;

  function itemFor(kind: RailKind): BoardItem {
    const base = sections.find((s) => s?.type === kind) ?? {};
    const d = draftBySections[kind] ?? {};
    return {
      kind,
      enabled: d.enabled ?? base.enabled !== false,
      title: d.title ?? base.title ?? "",
      subtitle: d.subtitle ?? base.subtitle ?? "",
      limit: d.limit ?? base.limit ?? 6,
    };
  }

  function setEnabled(kind: RailKind, enabled: boolean) {
    onDraftChange(kind, { enabled });
    const next = sections.map((s) =>
      s?.type === kind ? { ...s, enabled } : s,
    );
    autosaveSections(next, { debounceMs: 0 });
  }

  function move(kind: RailKind, dir: -1 | 1) {
    const index = sections.findIndex((s) => s?.type === kind);
    const swapIndex = index + dir;
    if (index < 0 || swapIndex < 0 || swapIndex >= sections.length) return;
    // Category sections are pinned — nothing moves past them.
    const isPinned = (s: any) =>
      s?.type === "topCategories" || s?.type === "productCategoryGrid";
    if (isPinned(sections[swapIndex])) return;
    const next = [...sections];
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
    autosaveSections(next, { debounceMs: 0 });
    setFlashKind(kind);
    window.setTimeout(() => setFlashKind((k) => (k === kind ? null : k)), 500);
  }

  const active = railKindsInOrder.filter((k) => itemFor(k).enabled);
  const inactive = railKindsInOrder.filter((k) => !itemFor(k).enabled);

  return (
    <div className="space-y-4 pb-10">
      {active.map((kind, i) => {
        const item = itemFor(kind);
        const meta = RAIL_META[kind];

        return (
          <motion.div
            key={kind}
            layout
            transition={{ type: "spring", stiffness: 500, damping: 38 }}
            className={cn(
              "space-y-3 rounded-lg border border-l-4 bg-card p-3.5 transition-[box-shadow,border-color] duration-300",
              meta.accent,
              flashKind === kind
                ? "ring-2 ring-primary/40 shadow-md"
                : "shadow-sm",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">{meta.title}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {meta.description}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded p-1.5 text-blue-600 transition-colors hover:bg-blue-50 active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                      disabled={i === 0}
                      onClick={() => move(kind, -1)}
                      aria-label="Move up"
                    >
                      <ChevronUp className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Move up on the page</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded p-1.5 text-blue-600 transition-colors hover:bg-blue-50 active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                      disabled={i === active.length - 1}
                      onClick={() => move(kind, 1)}
                      aria-label="Move down"
                    >
                      <ChevronDown className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Move down on the page</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded p-1.5 text-red-600 transition-colors hover:bg-red-50 active:scale-90"
                      onClick={() => setEnabled(kind, false)}
                      aria-label="Take off the page"
                    >
                      <X className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Take off the page</TooltipContent>
                </Tooltip>
              </div>
            </div>

            <LabeledInput
              label="Title"
              value={item.title}
              onChange={(v) => {
                onDraftChange(kind, { title: v });
                const next = sections.map((s) =>
                  s?.type === kind ? { ...s, title: v } : s,
                );
                autosaveSections(next);
              }}
              placeholder={meta.defaultTitle}
            />
            <LabeledInput
              label="Line under it"
              value={item.subtitle}
              onChange={(v) => {
                onDraftChange(kind, { subtitle: v });
                const next = sections.map((s) =>
                  s?.type === kind ? { ...s, subtitle: v } : s,
                );
                autosaveSections(next);
              }}
            />
            <LabeledInput
              label="How many products to show"
              value={String(item.limit)}
              onChange={(v) => {
                const n = Math.max(1, Math.min(24, Number(v) || 6));
                onDraftChange(kind, { limit: n });
                const next = sections.map((s) =>
                  s?.type === kind ? { ...s, limit: n } : s,
                );
                autosaveSections(next);
              }}
            />
          </motion.div>
        );
      })}

      {inactive.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground">
            Not on the page
          </div>
          {inactive.map((kind) => {
            const meta = RAIL_META[kind];
            return (
              <LabeledSwitch
                key={kind}
                label={meta.title}
                checked={false}
                onCheckedChange={() => setEnabled(kind, true)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

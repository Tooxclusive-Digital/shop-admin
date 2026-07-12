/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useDrag } from "react-dnd";
import { LuGripVertical } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { Panel, LabeledInput } from "../helpers/helpers";
import { RAIL_DND_TYPE } from "../previews/general-preview";

/**
 * Form editors for the homepage rail sections (latestProducts,
 * onSaleProducts, bestSellersProducts). Reordering and removing active
 * sections happens by dragging them directly in the live preview (see
 * RailRow in general-preview.tsx); inactive sections here are themselves
 * draggable — drag one into the preview's section list to activate it at
 * that position, same drag type/gesture, no separate "Add" click.
 */

export type RailKind = "latestProducts" | "onSaleProducts" | "bestSellersProducts";

export const RAIL_META: Record<
  RailKind,
  { title: string; description: string; defaultTitle: string }
> = {
  latestProducts: {
    title: "New arrivals",
    description: "A rail of your most recently added products.",
    defaultTitle: "The Latest",
  },
  onSaleProducts: {
    title: "On sale",
    description: "A rail of products currently discounted.",
    defaultTitle: "Deals & Discounts",
  },
  bestSellersProducts: {
    title: "Best sellers",
    description: "A rail of your top-selling products.",
    defaultTitle: "Best Sellers",
  },
};

type BoardItem = {
  kind: RailKind;
  enabled: boolean;
  title: string;
  subtitle: string;
  limit: number;
};

function InactiveRailChip({ kind }: { kind: RailKind }) {
  const meta = RAIL_META[kind];

  const [{ isDragging }, drag] = useDrag(
    () => ({
      type: RAIL_DND_TYPE,
      item: { railType: kind, index: -1 }, // index -1: not currently in the active list
      collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    }),
    [kind]
  );

  return (
    <div
      ref={drag as unknown as React.Ref<HTMLDivElement>}
      className={cn(
        "flex cursor-grab items-center gap-3 rounded-lg border border-dashed bg-muted/20 px-3 py-2.5 transition hover:border-primary/50 hover:bg-muted/40",
        isDragging && "opacity-40"
      )}
      title="Drag onto the preview to add it to your homepage"
    >
      <LuGripVertical className="shrink-0 text-muted-foreground" size={16} />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{meta.title}</div>
        <div className="text-[11px] text-muted-foreground">
          {meta.description}
        </div>
      </div>
    </div>
  );
}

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
    patch: { enabled?: boolean; title?: string; subtitle?: string; limit?: number }
  ) => void;
  autosaveSections: (next: any[], opts?: { debounceMs?: number }) => void;
}) {
  const railKindsInOrder = sections
    .map((s) => s?.type)
    .filter((t): t is RailKind => t in RAIL_META);

  if (railKindsInOrder.length === 0) return null;

  function itemFor(kind: RailKind): BoardItem {
    const base = sections.find((s) => s?.type === kind) ?? {};
    const d = draftBySections[kind] ?? {};
    return {
      kind,
      enabled: d.enabled ?? !!base.enabled,
      title: d.title ?? base.title ?? "",
      subtitle: d.subtitle ?? base.subtitle ?? "",
      limit: d.limit ?? base.limit ?? 6,
    };
  }

  function setEnabled(kind: RailKind, enabled: boolean) {
    onDraftChange(kind, { enabled });
    const next = sections.map((s) =>
      s?.type === kind ? { ...s, enabled } : s
    );
    autosaveSections(next, { debounceMs: 0 });
  }

  const active = railKindsInOrder.filter((k) => itemFor(k).enabled);
  const inactive = railKindsInOrder.filter((k) => !itemFor(k).enabled);

  return (
    <div className="space-y-4">
      {active.map((kind) => {
        const item = itemFor(kind);
        const meta = RAIL_META[kind];

        return (
          <Panel
            key={kind}
            title={meta.title}
            description={meta.description}
            onRemove={() => setEnabled(kind, false)}
          >
            <LabeledInput
              label="Title"
              value={item.title}
              onChange={(v) => {
                onDraftChange(kind, { title: v });
                const next = sections.map((s) =>
                  s?.type === kind ? { ...s, title: v } : s
                );
                autosaveSections(next);
              }}
              placeholder={meta.defaultTitle}
            />
            <LabeledInput
              label="Subtitle"
              value={item.subtitle}
              onChange={(v) => {
                onDraftChange(kind, { subtitle: v });
                const next = sections.map((s) =>
                  s?.type === kind ? { ...s, subtitle: v } : s
                );
                autosaveSections(next);
              }}
            />
            <LabeledInput
              label="Number of products to show"
              value={String(item.limit)}
              onChange={(v) => {
                const n = Math.max(1, Math.min(24, Number(v) || 6));
                onDraftChange(kind, { limit: n });
                const next = sections.map((s) =>
                  s?.type === kind ? { ...s, limit: n } : s
                );
                autosaveSections(next);
              }}
            />
          </Panel>
        );
      })}

      {inactive.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground">
            Not on homepage — drag onto the preview to add
          </div>
          {inactive.map((kind) => (
            <InactiveRailChip key={kind} kind={kind} />
          ))}
        </div>
      )}
    </div>
  );
}

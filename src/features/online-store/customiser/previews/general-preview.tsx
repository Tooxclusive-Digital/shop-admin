/* eslint-disable @typescript-eslint/no-explicit-any */
import * as React from "react";
import { useDrag, useDrop } from "react-dnd";
import { LuGripVertical } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { fieldHighlightClass } from "../helpers/helpers";
import type { PreviewBreakpoint } from "../types/customiser.type";

export const RAIL_DND_TYPE = "PREVIEW_RAIL_SECTION";

const GeneralPreview = ({
  section,
  draft,
  hero,
  homeSections = [],
  breakpoint = "desktop",
  onReorderRails,
  onRemoveRail,
}: {
  section: string;
  draft: any;
  hero: any;
  homeSections?: any[];
  breakpoint?: PreviewBreakpoint;
  /** Called with the new order of rail section types after a preview drag-reorder. */
  onReorderRails?: (order: (typeof RAIL_TYPES)[number][]) => void;
  /** Called when a rail section is dragged out of the preview to remove it from the homepage. */
  onRemoveRail?: (railType: (typeof RAIL_TYPES)[number]) => void;
}) => {
  const focusedField: string | null | undefined = draft?.focusedField;
  // These grids simulate the storefront at a chosen width, not the real
  // browser viewport — so column counts must key off `breakpoint`, not
  // Tailwind's `md:` (which reflects the actual window size).
  const categoryCols = breakpoint === "mobile" ? "grid-cols-2" : "grid-cols-5";
  const productCols = breakpoint === "mobile" ? "grid-cols-2" : "grid-cols-4";
  const previewHeroEnabled =
    section === "homepage" ? draft.heroEnabled : !!hero?.enabled;
  const previewHeroHeading =
    section === "homepage" ? draft.heroHeading : hero?.content?.heading ?? "";
  const previewHeroSubtext =
    section === "homepage"
      ? draft.heroSubtext
      : hero?.content?.description ?? "";

  const previewBottomStripEnabled =
    section === "homepage"
      ? !!draft.heroBottomStripEnabled
      : !!hero?.bottomStrip?.enabled;

  const previewBottomStripText =
    section === "homepage"
      ? draft.heroBottomStripText ?? ""
      : hero?.bottomStrip?.text ?? "";

  const previewHeroCtaLabel =
    section === "homepage"
      ? draft.heroCtaLabel
      : hero?.content?.cta?.label ?? "";

  const previewHeroCtaHref =
    section === "homepage"
      ? draft.heroCtaHref
      : hero?.content?.cta?.href ?? "#";

  // Live edits from the sections editor (enable toggles, title/subtitle)
  // aren't saved until the merchant hits Save, but should still show up
  // here immediately — same as hero fields do — while on the Homepage tab.
  const sectionsDraft: Record<string, any> =
    section === "homepage" ? (draft?.homeSectionsDraft ?? {}) : {};

  // The live storefront always fetches real categories itself — it never
  // reads `topCategories.categories` from config. These slots are filled
  // with preview-only demo images (draft.topCategoriesDemoImages) so the
  // section doesn't look empty before the merchant has real categories.
  const topCategoryImages: (string | null)[] = draft?.topCategoriesDemoImages ?? [
    null,
    null,
    null,
    null,
    null,
  ];

  // "Shop by category" is always first — it's the main entry point into
  // the catalog, so it's pinned rather than reorderable. Rail sections
  // follow in real array order (matching the live storefront's render
  // order) and can be dragged to reorder right here in the preview.
  const topCategoriesSection = homeSections.find(
    (s: any) => s?.type === "topCategories"
  );
  const railSections = homeSections
    .map((base: any) => {
      if (!RAIL_TYPES.includes(base?.type)) return null;
      const withDraft = { ...base, ...sectionsDraft[base.type] };
      return withDraft.enabled !== false ? withDraft : null;
    })
    .filter((s: any): s is any => !!s);

  const previewSections = [
    ...(topCategoriesSection
      ? [{ ...topCategoriesSection, ...sectionsDraft.topCategories }]
      : []),
    ...railSections,
  ];

  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <div>
        {/* Home hero */}
        {previewHeroEnabled && (
          <div
            className={cn(
              "relative",
              section === "homepage" &&
                "ring-inset ring-2 ring-muted-foreground/30"
            )}
          >
            <div className="aspect-16/6 w-full bg-black/10 relative">
              {hero?.image?.src && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={hero.image.src}
                  alt={hero.image.alt ?? "Hero"}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}

              {/* Dark overlay for text contrast */}
              <div className="absolute inset-0 bg-black/10" />

              {/* Optional gradient (looks nicer) */}
              <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/40 to-black/20" />

              <div
                className={cn(
                  "absolute inset-0 flex items-center justify-center",
                  breakpoint === "mobile" ? "p-4" : "p-8"
                )}
              >
                <div
                  className={cn(
                    "text-center text-white space-y-2 relative z-10",
                    breakpoint === "mobile" ? "max-w-xs" : "max-w-xl"
                  )}
                >
                  <div
                    className={cn(
                      "font-semibold w-fit mx-auto",
                      breakpoint === "mobile" ? "text-xl" : "text-3xl",
                      fieldHighlightClass(focusedField, "hero.heading")
                    )}
                  >
                    {previewHeroHeading || "Headline"}
                  </div>

                  <div
                    className={cn(
                      "opacity-90 w-fit mx-auto",
                      breakpoint === "mobile" ? "text-xs" : "text-sm",
                      fieldHighlightClass(focusedField, "hero.subtext")
                    )}
                  >
                    {previewHeroSubtext || "Subtext"}
                  </div>

                  {previewHeroCtaLabel && (
                    <div className="pt-4 flex justify-center">
                      <a
                        href={previewHeroCtaHref || "#"}
                        className={cn(
                          "inline-flex items-center justify-center rounded-full font-medium",
                          breakpoint === "mobile"
                            ? "px-4 py-1.5 text-xs"
                            : "px-5 py-2 text-sm",
                          fieldHighlightClass(focusedField, "hero.cta"),
                          fieldHighlightClass(
                            focusedField,
                            "theme.primaryColor"
                          )
                        )}
                        style={{
                          backgroundColor: "hsl(var(--preview-primary))",
                          color: "hsl(var(--preview-primary-foreground))",
                        }}
                        onClick={(e) => e.preventDefault()} // preview only
                      >
                        {previewHeroCtaLabel}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {previewHeroCtaLabel && (
                <div className="pt-3">
                  <span
                    className="inline-block rounded-full px-5 py-2 text-sm font-medium"
                    style={{
                      backgroundColor: "hsl(var(--preview-primary))",
                      color: "hsl(var(--preview-primary-foreground))",
                    }}
                  >
                    {previewHeroCtaLabel}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {previewBottomStripEnabled && previewBottomStripText && (
          <div
            className={cn(
              "px-4 py-3 text-xs border-t text-center font-medium",
              section === "homepage" &&
                "ring-inset ring-2 ring-muted-foreground/30",
              fieldHighlightClass(focusedField, "hero.bottomStrip")
            )}
            style={{
              backgroundColor: "hsl(var(--preview-primary))",
              color: "hsl(var(--preview-primary-foreground))",
            }}
          >
            {previewBottomStripText}
          </div>
        )}

        {/* Homepage sections — rendered in the same order as the live storefront */}
        <div className="px-4 py-6 space-y-8">
          {previewSections.map((s: any, i: number) =>
            s.type === "topCategories" ? (
              <div key={`${s.type}-${i}`} className="space-y-3">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-sm font-semibold">
                      {s.title || "Shop by category"}
                    </div>
                    {s.subtitle && (
                      <div className="text-xs text-muted-foreground">
                        {s.subtitle}
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">View all</div>
                </div>

                <div className={cn("grid gap-3", categoryCols)}>
                  {topCategoryImages.map((src, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border bg-white overflow-hidden"
                    >
                      <div className="aspect-4/3 bg-muted relative">
                        {src ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={src}
                            alt=""
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        ) : (
                          <SkeletonBlock />
                        )}
                      </div>
                      <div className="p-2">
                        <div className="text-xs font-medium truncate text-muted-foreground">
                          Category
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="text-[11px] text-muted-foreground">
                  Your real categories will show here automatically.
                </div>
              </div>
            ) : (
              <RailRow
                key={`${s.type}-${i}`}
                railType={s.type}
                railIndex={railSections.findIndex((r: any) => r.type === s.type)}
                onReorder={
                  section === "homepage" && onReorderRails
                    ? (draggedType, _from, to) => {
                        const order = railSections.map((r: any) => r.type);
                        const next = order.filter((t) => t !== draggedType);
                        next.splice(to, 0, draggedType);
                        onReorderRails(next);
                      }
                    : undefined
                }
                onRemove={
                  section === "homepage" && onRemoveRail
                    ? (t) => onRemoveRail(t as (typeof RAIL_TYPES)[number])
                    : undefined
                }
              >
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-sm font-semibold">
                      {s.title ||
                        RAIL_DEFAULT_TITLE[
                          s.type as (typeof RAIL_TYPES)[number]
                        ]}
                    </div>
                    {s.subtitle && (
                      <div className="text-xs text-muted-foreground">
                        {s.subtitle}
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">See more</div>
                </div>

                <div className={cn("grid gap-3", productCols)}>
                  {Array.from({ length: Math.min(s.limit ?? 6, 8) }).map(
                    (_, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border bg-white overflow-hidden"
                      >
                        <div className="aspect-square bg-muted relative">
                          <SkeletonBlock />
                        </div>

                        <div className="p-3 space-y-2">
                          <div className="h-3 w-4/5 rounded bg-muted animate-pulse" />
                          <div className="h-3 w-2/3 rounded bg-muted animate-pulse" />

                          <div className="pt-1 flex items-center justify-between">
                            <div className="h-3 w-16 rounded bg-muted animate-pulse" />
                            <div className="h-8 w-20 rounded-full bg-muted animate-pulse" />
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </RailRow>
            )
          )}

          {section === "homepage" && railSections.length === 0 && (
            <RailInsertZone
              onDropRail={(railType) =>
                onReorderRails?.([railType as (typeof RAIL_TYPES)[number]])
              }
            />
          )}

          {previewSections.length === 0 && section !== "homepage" && (
            <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
              No homepage sections configured yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GeneralPreview;

type RailRowDragItem = { railType: string; index: number };

function RailRow({
  railType,
  railIndex,
  onReorder,
  onRemove,
  children,
}: {
  railType: string;
  railIndex: number;
  /** from: source index (-1 if dragged in from the inactive palette), to: drop position. */
  onReorder?: (draggedType: string, from: number, to: number) => void;
  onRemove?: (railType: string) => void;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const draggable = !!onReorder || !!onRemove;

  const [{ isDragging }, drag] = useDrag<
    RailRowDragItem,
    unknown,
    { isDragging: boolean }
  >(
    () => ({
      type: RAIL_DND_TYPE,
      item: { railType, index: railIndex },
      canDrag: draggable,
      collect: (monitor) => ({ isDragging: monitor.isDragging() }),
      end: (item, monitor) => {
        // Dropped outside any valid reorder target (e.g. off the section
        // list entirely) — treat as "remove from homepage". Only applies
        // to items that were already active (index >= 0).
        if (!monitor.didDrop() && onRemove && item.index >= 0) {
          onRemove(item.railType);
        }
      },
    }),
    [railType, railIndex, draggable, onRemove]
  );

  const [{ isOver }, drop] = useDrop<RailRowDragItem, unknown, { isOver: boolean }>(
    () => ({
      accept: RAIL_DND_TYPE,
      hover: (dragItem) => {
        if (!ref.current || !onReorder) return;
        if (dragItem.railType === railType) return;
        // Same-list reorder: move continuously as the pointer passes over
        // rows. Cross-source inserts (from the inactive palette) commit
        // once on drop instead, so they don't jitter mid-drag.
        if (dragItem.index >= 0) {
          onReorder(dragItem.railType, dragItem.index, railIndex);
          dragItem.index = railIndex;
        }
      },
      drop: (dragItem) => {
        if (dragItem.index === -1 && onReorder) {
          onReorder(dragItem.railType, -1, railIndex);
        }
      },
      collect: (monitor) => ({ isOver: monitor.isOver({ shallow: true }) }),
    }),
    [railType, railIndex, onReorder]
  );

  const dragDropRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      ref.current = node;
      if (draggable) drag(drop(node));
    },
    [drag, drop, draggable]
  );

  return (
    <div
      ref={dragDropRef}
      className={cn(
        "relative space-y-3 rounded-lg transition",
        draggable && "pl-6",
        isOver && "bg-muted/30",
        isDragging && "opacity-40"
      )}
    >
      {draggable && (
        <div
          className="absolute left-0 top-0.5 cursor-grab text-muted-foreground"
          title="Drag to reorder, or drag off the page to remove"
        >
          <LuGripVertical size={16} />
        </div>
      )}
      {children}
    </div>
  );
}

/** Drop target shown when no rail sections are active yet, so dragging the
 * first one in from the palette has somewhere to land. */
function RailInsertZone({
  onDropRail,
}: {
  onDropRail: (railType: string) => void;
}) {
  const [{ isOver }, drop] = useDrop<
    { railType: string; index: number },
    unknown,
    { isOver: boolean }
  >(
    () => ({
      accept: RAIL_DND_TYPE,
      drop: (item) => onDropRail(item.railType),
      collect: (monitor) => ({ isOver: monitor.isOver() }),
    }),
    [onDropRail]
  );

  return (
    <div
      ref={drop as unknown as React.Ref<HTMLDivElement>}
      className={cn(
        "rounded-lg border-2 border-dashed p-6 text-center text-xs transition",
        isOver
          ? "border-primary bg-primary/5 text-primary"
          : "border-muted-foreground/25 text-muted-foreground"
      )}
    >
      Drag a section here to add it to your homepage
    </div>
  );
}

const RAIL_TYPES = [
  "latestProducts",
  "onSaleProducts",
  "bestSellersProducts",
] as const;

const RAIL_DEFAULT_TITLE: Record<(typeof RAIL_TYPES)[number], string> = {
  latestProducts: "The Latest",
  onSaleProducts: "Deals & Discounts",
  bestSellersProducts: "Best Sellers",
};

function SkeletonBlock() {
  return (
    <div className="absolute inset-0">
      {/* simple shimmer */}
      <div className="h-full w-full animate-pulse bg-linear-to-r from-muted via-muted/60 to-muted" />
    </div>
  );
}

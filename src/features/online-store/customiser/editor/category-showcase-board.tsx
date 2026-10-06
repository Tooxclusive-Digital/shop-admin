/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { ChevronDown, ChevronUp, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { LabeledInput } from "../helpers/helpers";
import { LayoutChoiceCards } from "./layout-choice-cards";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { Button } from "@/shared/ui/button";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import { RAIL_TYPES } from "./homepage-section-board";

/**
 * Merchant-curated "Shop <Category>" homepage blocks — unlike the
 * algorithmic rails (new/on-sale/best-sellers), each of these shows one
 * specific category, and a store can feature up to MAX_SHOWCASES of them.
 */

const MAX_SHOWCASES = 3;

type ShowcaseSection = {
  type: "categoryShowcase";
  id: string;
  enabled?: boolean;
  categoryId: string;
  categorySlug: string;
  title?: string;
  subtitle?: string;
  limit?: number;
  display?: "rail" | "grid";
};

export function CategoryShowcaseBoard({
  sections,
  autosaveSections,
}: {
  sections: any[];
  autosaveSections: (next: any[], opts?: { debounceMs?: number }) => void;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { categories, isLoading: categoriesLoading } = useCategories(
    session,
    axios,
    activeStoreId,
  );

  const [flashId, setFlashId] = React.useState<string | null>(null);

  const showcases: ShowcaseSection[] = sections.filter(
    (s): s is ShowcaseSection => s?.type === "categoryShowcase",
  );

  function patch(id: string, changes: Partial<ShowcaseSection>) {
    const next = sections.map((s) =>
      s?.type === "categoryShowcase" && s.id === id ? { ...s, ...changes } : s,
    );
    autosaveSections(next);
  }

  function remove(id: string) {
    const next = sections.filter(
      (s) => !(s?.type === "categoryShowcase" && s.id === id),
    );
    autosaveSections(next, { debounceMs: 0 });
  }

  function addShowcase() {
    const firstAvailable = categories.find(
      (c) => !showcases.some((s) => s.categoryId === c.id),
    );
    if (!firstAvailable) return;

    const newSection: ShowcaseSection = {
      type: "categoryShowcase",
      id: crypto.randomUUID(),
      enabled: true,
      categoryId: firstAvailable.id,
      categorySlug: firstAvailable.slug,
      title: firstAvailable.name,
      subtitle: "",
      limit: 6,
      display: "rail",
    };

    // Category showcases sit above the product tabs/rails when both
    // exist — insert before the first productTabs or rail-type section
    // (or at the end if neither is present yet).
    const insertBeforeIdx = sections.findIndex(
      (s) => s?.type === "productTabs" || (s?.type && RAIL_TYPES.includes(s.type)),
    );
    const next =
      insertBeforeIdx === -1
        ? [...sections, newSection]
        : [
            ...sections.slice(0, insertBeforeIdx),
            newSection,
            ...sections.slice(insertBeforeIdx),
          ];

    autosaveSections(next, { debounceMs: 0 });
  }

  function move(id: string, dir: -1 | 1) {
    const index = sections.findIndex(
      (s) => s?.type === "categoryShowcase" && s.id === id,
    );
    const swapIndex = index + dir;
    if (index < 0 || swapIndex < 0 || swapIndex >= sections.length) return;
    const isPinned = (s: any) =>
      s?.type === "topCategories" || s?.type === "productCategoryGrid";
    if (isPinned(sections[swapIndex])) return;
    const next = [...sections];
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
    autosaveSections(next, { debounceMs: 0 });
    setFlashId(id);
    window.setTimeout(() => setFlashId((k) => (k === id ? null : k)), 500);
  }

  const atLimit = showcases.length >= MAX_SHOWCASES;
  const noCategoriesAtAll = !categoriesLoading && categories.length === 0;
  const noCategoriesLeft =
    !categoriesLoading &&
    categories.length > 0 &&
    categories.every((c) => showcases.some((s) => s.categoryId === c.id));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">Category showcases</div>
          <div className="mt-1 text-xs text-muted-foreground">
            Feature specific categories on your homepage
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={
            atLimit ||
            categoriesLoading ||
            noCategoriesLeft ||
            noCategoriesAtAll
          }
          onClick={addShowcase}
        >
          <Plus className="size-4" />
          Add
        </Button>
      </div>

      {noCategoriesAtAll && (
        <p className="text-[11px] text-muted-foreground">
          You don&apos;t have any categories yet — create one in Products →
          Categories, then come back here to feature it on your homepage.
        </p>
      )}

      {showcases.map((section, i) => {
        const category = categories.find((c) => c.id === section.categoryId);

        return (
          <motion.div
            key={section.id}
            layout
            transition={{ type: "spring", stiffness: 500, damping: 38 }}
            className={cn(
              "space-y-3 rounded-lg border border-l-4 border-l-indigo-400 bg-card p-3.5 transition-[box-shadow,border-color] duration-300",
              flashId === section.id
                ? "ring-2 ring-primary/40 shadow-md"
                : "shadow-sm",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">
                  Shop {category?.name ?? "…"}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Products from this category, in the order you choose below.
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded p-1.5 text-blue-600 transition-colors hover:bg-blue-50 active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                      disabled={i === 0}
                      onClick={() => move(section.id, -1)}
                      aria-label="Move up"
                    >
                      <ChevronUp className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Move up on the homepage</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded p-1.5 text-blue-600 transition-colors hover:bg-blue-50 active:scale-90 disabled:pointer-events-none disabled:opacity-30"
                      disabled={i === showcases.length - 1}
                      onClick={() => move(section.id, 1)}
                      aria-label="Move down"
                    >
                      <ChevronDown className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Move down on the homepage</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded p-1.5 text-red-600 transition-colors hover:bg-red-50 active:scale-90"
                      onClick={() => remove(section.id)}
                      aria-label="Remove from homepage"
                    >
                      <X className="size-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>Remove from homepage</TooltipContent>
                </Tooltip>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium">Category</div>
              <select
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                value={section.categoryId}
                onChange={(e) => {
                  const next = categories.find((c) => c.id === e.target.value);
                  if (!next) return;
                  patch(section.id, {
                    categoryId: next.id,
                    categorySlug: next.slug,
                  });
                }}
              >
                {categories
                  .filter(
                    (c) =>
                      c.id === section.categoryId ||
                      !showcases.some((s) => s.categoryId === c.id),
                  )
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <LabeledInput
              label="Title"
              value={section.title ?? ""}
              onChange={(v) => patch(section.id, { title: v })}
              placeholder={category?.name}
            />
            <LabeledInput
              label="Subtitle"
              value={section.subtitle ?? ""}
              onChange={(v) => patch(section.id, { subtitle: v })}
            />
            <LabeledInput
              label="Number of products to show"
              value={String(section.limit ?? 6)}
              onChange={(v) => {
                const n = Math.max(1, Math.min(24, Number(v) || 6));
                patch(section.id, { limit: n });
              }}
            />

            <div className="space-y-2 pt-1">
              <div className="text-xs font-medium">How it&apos;s shown</div>
              <LayoutChoiceCards
                options={[
                  {
                    value: "rail" as const,
                    label: "Scrolling row",
                    diagram: "rail",
                  },
                  {
                    value: "grid" as const,
                    label: "Grid of cards",
                    diagram: "grid",
                  },
                ]}
                value={section.display ?? "rail"}
                onChange={(v) => patch(section.id, { display: v })}
              />
            </div>
          </motion.div>
        );
      })}

      {atLimit && (
        <p className="text-[11px] text-muted-foreground">
          You&apos;ve reached the limit of {MAX_SHOWCASES} category showcases.
          Remove one to add a different category.
        </p>
      )}
    </div>
  );
}

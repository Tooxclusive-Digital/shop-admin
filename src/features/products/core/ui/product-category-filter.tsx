"use client";

import { useMemo } from "react";
import type { Session } from "next-auth";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import type { Category } from "@/features/products/categories/types/category.type";

export const ALL_CATEGORIES = "all";

/**
 * Categories in tree order — each parent followed by its children, both
 * alphabetical — with their depth, so the list reads like the category
 * tree rather than a flat jumble of "Bedding" and "Duvet covers".
 */
function treeOrder(categories: Category[]) {
  const byParent = new Map<string | null, Category[]>();
  for (const c of categories) {
    const key = c.parentId ?? null;
    byParent.set(key, [...(byParent.get(key) ?? []), c]);
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }

  const ids = new Set(categories.map((c) => c.id));
  const out: { category: Category; depth: number }[] = [];
  const seen = new Set<string>();
  const walk = (parentId: string | null, depth: number) => {
    for (const category of byParent.get(parentId) ?? []) {
      if (seen.has(category.id)) continue;
      seen.add(category.id);
      out.push({ category, depth });
      walk(category.id, depth + 1);
    }
  };
  walk(null, 0);
  // A category whose parent isn't in this list (another store's, or
  // deleted) would otherwise never be reached; show it at the top level.
  for (const c of categories) {
    if (!seen.has(c.id) && (!c.parentId || !ids.has(c.parentId))) {
      seen.add(c.id);
      out.push({ category: c, depth: 0 });
      walk(c.id, 1);
    }
  }
  return out;
}

/**
 * Narrows the product list to one category, subcategories included —
 * the backend expands a parent to everything filed under it.
 */
export function ProductCategoryFilter({
  session,
  value,
  onChange,
}: {
  session: Session | null;
  value: string;
  onChange: (next: string) => void;
}) {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { categories, isLoading } = useCategories(
    session,
    axios,
    activeStoreId,
  );
  const options = useMemo(() => treeOrder(categories), [categories]);

  // Nothing to filter by: no control rather than a dropdown of one.
  if (!isLoading && options.length === 0) return null;

  return (
    <Select value={value} onValueChange={onChange} disabled={isLoading}>
      <SelectTrigger className="w-48" aria-label="Filter by category">
        <SelectValue placeholder="All categories" />
      </SelectTrigger>
      <SelectContent className="max-h-80">
        <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
        {options.map(({ category, depth }) => (
          <SelectItem key={category.id} value={category.id}>
            <span style={{ paddingLeft: depth * 12 }}>{category.name}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, Lock } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import { Panel } from "../helpers/helpers";
import {
  collectionHref,
  isBuiltInNavItem,
  isNavItemVisible,
  type NavItemLike,
} from "../helpers/nav-items";

export function NavItemsEditor({
  items,
  headerMenu,
  onChange,
}: {
  items: NavItemLike[];
  /** Shop/About/Contact/Blog toggles from the switches above. */
  headerMenu?: {
    shop?: boolean;
    about?: boolean;
    contact?: boolean;
    blog?: boolean;
  };
  /** Receives the full nav.items array, built-ins included, in order. */
  onChange: (next: NavItemLike[]) => void;
}) {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { session } = useAuthPermissions();
  const { categories, isLoading } = useCategories(
    session,
    axios,
    activeStoreId,
  );

  const [picked, setPicked] = React.useState<string>("");

  // Items switched off above aren't in the menu, so they shouldn't be
  // listed here either. They stay in the underlying array though —
  // hiding is a toggle, not a delete — so every mutation below maps
  // display indices back to the real ones.
  const visibleIndices = items
    .map((item, index) => (isNavItemVisible(item, headerMenu) ? index : -1))
    .filter((index) => index !== -1);
  const visibleItems = visibleIndices.map((index) => items[index]);

  // Collections already in the nav can't be added twice.
  const usedHrefs = new Set(items.map((i) => i.href));
  const all = categories ?? [];
  const available = all.filter(
    (c) => !usedHrefs.has(collectionHref(c, all)),
  );

  const addCollection = () => {
    const category = all.find((c) => c.id === picked);
    if (!category) return;

    onChange([
      ...items,
      { label: category.name, href: collectionHref(category, all) },
    ]);
    setPicked("");
  };

  const removeAt = (displayIndex: number) => {
    const realIndex = visibleIndices[displayIndex];
    onChange(items.filter((_, i) => i !== realIndex));
  };

  const moveBy = (displayIndex: number, delta: number) => {
    const targetDisplay = displayIndex + delta;
    if (targetDisplay < 0 || targetDisplay >= visibleIndices.length) return;

    // Swap with the adjacent *visible* item. Stepping one position in the
    // underlying array could land on a toggled-off item, which would look
    // like nothing happened.
    const from = visibleIndices[displayIndex];
    const to = visibleIndices[targetDisplay];

    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
  };

  return (
    <Panel
      title="Menu items"
      description="Add collections to your navigation. Home, Shop, About, Contact and Blog are managed above."
    >
      <div className="space-y-2">
        {visibleItems.map((item, index) => {
          const builtIn = isBuiltInNavItem(item);

          return (
            <div
              key={`${item.href}-${index}`}
              className="flex items-center gap-2 rounded-md border px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">
                  {item.label}
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  {item.href}
                </div>
              </div>

              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Move up"
                disabled={index === 0}
                onClick={() => moveBy(index, -1)}
              >
                <ArrowUp className="h-4 w-4" />
              </Button>

              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Move down"
                disabled={index === visibleItems.length - 1}
                onClick={() => moveBy(index, 1)}
              >
                <ArrowDown className="h-4 w-4" />
              </Button>

              {builtIn ? (
                <span
                  className="flex h-9 w-9 items-center justify-center text-muted-foreground"
                  title="Built-in link — toggle it in Menu links above"
                >
                  <Lock className="h-3.5 w-3.5" />
                </span>
              ) : (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${item.label}`}
                  onClick={() => removeAt(index)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 pt-2">
        <Select value={picked} onValueChange={setPicked}>
          <SelectTrigger className="flex-1">
            <SelectValue
              placeholder={
                isLoading
                  ? "Loading collections…"
                  : available.length === 0
                    ? "No collections left to add"
                    : "Choose a collection"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {available.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="secondary"
          disabled={!picked}
          onClick={addCollection}
        >
          <Plus className="mr-1 h-4 w-4" />
          Add
        </Button>
      </div>
    </Panel>
  );
}

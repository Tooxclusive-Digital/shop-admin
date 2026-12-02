"use client";

import { Checkbox } from "@/shared/ui/checkbox";
import type { BundleItemOptions } from "../types/bundle.type";

const norm = (v: string | null | undefined) =>
  String(v ?? "")
    .trim()
    .toLowerCase();

const valueOf = (
  variant: BundleItemOptions["variants"][number],
  index: number,
) =>
  norm(
    index === 0 ? variant.option1 : index === 1 ? variant.option2 : variant.option3,
  );

const liveVariants = (item: BundleItemOptions) =>
  item.variants.filter((v) => v.isActive !== false);

/** Option names compared loosely, as the backend does: "Colour" is "color". */
export const normaliseOptionName = (name: string) =>
  norm(name).replace(/\s+/g, " ").replace(/^colour$/, "color");

/** Each option's ticked values, read from the offered variants (null = all). */
export function tickedValues(
  item: BundleItemOptions,
  allowed: string[] | null,
): Set<string>[] {
  const offered = allowed?.length
    ? liveVariants(item).filter((v) => allowed.includes(v.id))
    : null;
  return item.options.map((option, index) =>
    offered
      ? new Set(offered.map((v) => valueOf(v, index)).filter(Boolean))
      : new Set(option.values.map(norm)),
  );
}

/**
 * The variants offered for these ticked values: every live variant whose
 * values are all ticked. Null when every value is ticked, which also
 * offers variants added later.
 */
export function allowedFromTicks(
  item: BundleItemOptions,
  ticks: Set<string>[],
): string[] | null {
  const everything = item.options.every((option, index) =>
    option.values.every((value) => ticks[index]?.has(norm(value))),
  );
  if (everything) return null;
  return liveVariants(item)
    .filter((v) =>
      item.options.every((_, index) => {
        const value = valueOf(v, index);
        return !value || ticks[index]?.has(value);
      }),
    )
    .map((v) => v.id);
}

/** "All options", or the values offered where some are left out. */
export function offeredSummary(
  item: BundleItemOptions | undefined,
  allowed: string[] | null,
): string {
  if (!item || !allowed?.length || !item.options.length) return "All options";
  const ticks = tickedValues(item, allowed);
  const parts = item.options
    .map((option, index) => {
      const kept = option.values.filter((value) => ticks[index].has(norm(value)));
      return kept.length < option.values.length
        ? `${option.name}: ${kept.join(", ")}`
        : null;
    })
    .filter(Boolean);
  return parts.length ? parts.join(" · ") : "All options";
}

/**
 * Ticks for the option values a bundle item offers. Each option keeps at
 * least one value, so the item always has something to pick.
 */
export function BundleItemOptionsPanel({
  item,
  allowed,
  onChange,
}: {
  item: BundleItemOptions;
  allowed: string[] | null;
  onChange: (allowed: string[] | null) => void;
}) {
  const ticks = tickedValues(item, allowed);

  const toggle = (index: number, value: string, on: boolean) => {
    const next = ticks.map((set) => new Set(set));
    if (on) next[index].add(norm(value));
    else if (next[index].size > 1) next[index].delete(norm(value));
    onChange(allowedFromTicks(item, next));
  };

  return (
    <div className="space-y-3 rounded-md bg-muted/40 px-3 py-2.5">
      {item.options.map((option, index) => (
        <div key={option.name} className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">
            {option.name}
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {option.values.map((value) => {
              const id = `${item.productId}-${index}-${value}`;
              const checked = ticks[index].has(norm(value));
              return (
                <label
                  key={value}
                  htmlFor={id}
                  className="flex cursor-pointer items-center gap-1.5 text-sm"
                >
                  <Checkbox
                    id={id}
                    checked={checked}
                    disabled={checked && ticks[index].size === 1}
                    onCheckedChange={(on) => toggle(index, value, on === true)}
                  />
                  {value}
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

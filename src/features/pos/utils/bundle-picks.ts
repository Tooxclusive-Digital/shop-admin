/**
 * Picking a bundle at the till: one pick per unit of each item (a pillow ×2
 * can be two colours), shared options (Size) picked once for every item,
 * and the price from the bundle's rule — the same rules the backend checks
 * (BundleAvailabilityService.resolveSelections).
 */

export type BundleVariation = {
  id: string;
  price: string;
  stock_quantity: number;
  stock_status: string;
  attributes: { name: string; option: string }[];
};

export type BundleItem = {
  componentProductId: string;
  name: string;
  image: { src: string } | null;
  quantity: number;
  attributes: { name: string; options: string[] }[];
  variations: BundleVariation[];
};

export type BundleDetail = {
  id: string;
  name: string;
  discountPercent: number;
  priceMode: "discount" | "fixed";
  fixedPrice: number | null;
  sharedOptions: { key: string; name: string }[];
  components: BundleItem[];
};

export type BundleUnit = {
  id: string;
  item: BundleItem;
  /** 1-based, for "Pillow (2 of 2)". */
  index: number;
};

/** Per unit, the value picked for each of its own (unshared) options. */
export type UnitPicks = Record<string, Record<string, string>>;

const norm = (v: string | null | undefined) =>
  String(v ?? "")
    .trim()
    .toLowerCase();

export const optionKey = (name: string) =>
  norm(name).replace(/\s+/g, " ").replace(/^colour$/, "color");

export function unitsOf(detail: BundleDetail): BundleUnit[] {
  return detail.components.flatMap((item) =>
    Array.from({ length: Math.max(1, item.quantity) }, (_, i) => ({
      id: `${item.componentProductId}:${i}`,
      item,
      index: i + 1,
    })),
  );
}

const isShared = (detail: BundleDetail, name: string) =>
  detail.sharedOptions.some((o) => o.key === optionKey(name));

/** The options a unit picks itself: not shared, and with a real choice. */
export function ownOptions(detail: BundleDetail, item: BundleItem) {
  return item.attributes.filter(
    (a) => !isShared(detail, a.name) && a.options.length > 0,
  );
}

/** Every value a shared option offers across the items that have it. */
export function sharedValues(detail: BundleDetail, key: string): string[] {
  const seen = new Map<string, string>();
  for (const item of detail.components) {
    for (const a of item.attributes) {
      if (optionKey(a.name) !== key) continue;
      for (const v of a.options) if (!seen.has(norm(v))) seen.set(norm(v), v);
    }
  }
  return [...seen.values()];
}

/** The value a unit uses for `name`: the shared pick, its own, or the only one. */
function valueFor(
  detail: BundleDetail,
  unit: BundleUnit,
  name: string,
  shared: Record<string, string>,
  picks: UnitPicks,
): string | null {
  const attr = unit.item.attributes.find((a) => a.name === name);
  if (attr && attr.options.length === 1) return attr.options[0];
  if (isShared(detail, name)) return shared[optionKey(name)] ?? null;
  return picks[unit.id]?.[name] ?? null;
}

/** The variation a unit's picks land on, or null while any is missing. */
export function variationFor(
  detail: BundleDetail,
  unit: BundleUnit,
  shared: Record<string, string>,
  picks: UnitPicks,
): BundleVariation | null {
  if (!unit.item.attributes.length) return unit.item.variations[0] ?? null;
  const wanted = unit.item.attributes.map((a) => ({
    name: a.name,
    value: valueFor(detail, unit, a.name, shared, picks),
  }));
  if (wanted.some((w) => !w.value)) return null;
  return (
    unit.item.variations.find((v) =>
      wanted.every((w) =>
        v.attributes.some(
          (attr) => attr.name === w.name && norm(attr.option) === norm(w.value),
        ),
      ),
    ) ?? null
  );
}

/** Whether `value` for `name` gives this unit a variation, and whether it's in stock. */
export function optionState(
  detail: BundleDetail,
  unit: BundleUnit,
  name: string,
  value: string,
  shared: Record<string, string>,
  picks: UnitPicks,
): "in" | "out" | "none" {
  const others = unit.item.attributes
    .filter((a) => a.name !== name)
    .map((a) => ({
      name: a.name,
      value: valueFor(detail, unit, a.name, shared, picks),
    }))
    .filter((w) => w.value);
  const candidates = unit.item.variations.filter(
    (v) =>
      v.attributes.some(
        (attr) => attr.name === name && norm(attr.option) === norm(value),
      ) &&
      others.every((w) =>
        v.attributes.some(
          (attr) => attr.name === w.name && norm(attr.option) === norm(w.value),
        ),
      ),
  );
  if (!candidates.length) return "none";
  return candidates.every((v) => v.stock_quantity <= 0) ? "out" : "in";
}

export type ResolvedBundle = {
  selections: { componentProductId: string; variantId: string; quantity: number }[];
  unitPrice: number;
  separately: number;
  summary: string;
};

/** The finished picks, or null while any unit is unpicked. */
export function resolveBundle(
  detail: BundleDetail,
  shared: Record<string, string>,
  picks: UnitPicks,
): ResolvedBundle | null {
  const units = unitsOf(detail);
  const chosen = units.map((unit) => ({
    unit,
    variation: variationFor(detail, unit, shared, picks),
  }));
  if (chosen.some((c) => !c.variation)) return null;

  const grouped = new Map<string, { componentProductId: string; variantId: string; quantity: number; label: string }>();
  let separately = 0;
  for (const { unit, variation } of chosen) {
    separately += Number(variation!.price) || 0;
    const key = `${unit.item.componentProductId}:${variation!.id}`;
    const entry = grouped.get(key) ?? {
      componentProductId: unit.item.componentProductId,
      variantId: variation!.id,
      quantity: 0,
      label: [unit.item.name, variation!.attributes.map((a) => a.option).join(" / ")]
        .filter(Boolean)
        .join(" – "),
    };
    entry.quantity += 1;
    grouped.set(key, entry);
  }

  const unitPrice =
    detail.priceMode === "fixed" && detail.fixedPrice != null
      ? detail.fixedPrice
      : Math.round(separately * (1 - detail.discountPercent / 100) * 100) / 100;

  return {
    selections: [...grouped.values()].map((g) => ({
      componentProductId: g.componentProductId,
      variantId: g.variantId,
      quantity: g.quantity,
    })),
    unitPrice,
    separately,
    summary: [...grouped.values()]
      .map((g) => (g.quantity > 1 ? `${g.label} ×${g.quantity}` : g.label))
      .join(", "),
  };
}

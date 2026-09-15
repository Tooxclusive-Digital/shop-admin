/**
 * The groups a spec can belong to.
 *
 * A fixed set rather than free text so the storefront can predict what
 * it is rendering: "dimensions" becomes a size table, "layers" an
 * ordered list, and the rest fall through to a generic label/value
 * table. Free text meant a merchant could invent a group no renderer
 * had heard of, or file the same concept under three spellings.
 *
 * `other` is the deliberate escape hatch — it keeps a catalogue nobody
 * anticipated (speaker connectivity, phone storage) from being forced
 * into a wrong group, and renders as the generic table.
 */
export const SPEC_GROUPS = [
  { value: "dimensions", label: "Dimensions" },
  { value: "layers", label: "Layers" },
  { value: "materials", label: "Materials" },
  { value: "performance", label: "Performance" },
  { value: "care", label: "Care" },
] as const;

export type SpecGroupValue = (typeof SPEC_GROUPS)[number]["value"];

/** Sentinel for the free-text option; never stored as a group name. */
export const SPEC_GROUP_OTHER = "__other__";

export function isKnownSpecGroup(group: string): boolean {
  return SPEC_GROUPS.some((g) => g.value === group);
}

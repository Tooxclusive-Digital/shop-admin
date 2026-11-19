/**
 * What a variant's length, width and height can be in. Weight is always
 * kg: shipping weight bands are priced in it. Mirrors the backend's
 * src/domains/catalog/dimension-units.ts.
 */
export const DIMENSION_UNITS = [
  { value: "cm", label: "Centimetres" },
  { value: "m", label: "Metres" },
  { value: "in", label: "Inches" },
  { value: "ft", label: "Feet" },
] as const;

export type DimensionUnit = (typeof DIMENSION_UNITS)[number]["value"];

export const DEFAULT_DIMENSION_UNIT: DimensionUnit = "cm";

export const DIMENSION_UNIT_VALUES = DIMENSION_UNITS.map((u) => u.value) as [
  DimensionUnit,
  ...DimensionUnit[],
];

/** A unit from the API, or cm for anything else (sizes from before units). */
export function asDimensionUnit(value: unknown): DimensionUnit {
  return DIMENSION_UNIT_VALUES.includes(value as DimensionUnit)
    ? (value as DimensionUnit)
    : DEFAULT_DIMENSION_UNIT;
}

/**
 * Why stock was added or removed by hand, as the backend takes them
 * (adjustment-reasons.ts there). Kept on the movement for the Stock
 * Losses report. Each goes one way, except a count correction and Other.
 */
export type AdjustmentReason =
  | "received"
  | "damaged"
  | "lost"
  | "own_use"
  | "count_correction"
  | "other";

export type AdjustmentDirection = "in" | "out" | "either";

export const ADJUSTMENT_REASONS: ReadonlyArray<{
  value: AdjustmentReason;
  label: string;
  direction: AdjustmentDirection;
}> = [
  { value: "received", label: "Received from supplier", direction: "in" },
  { value: "damaged", label: "Damaged", direction: "out" },
  { value: "lost", label: "Lost or stolen", direction: "out" },
  { value: "own_use", label: "Own use", direction: "out" },
  { value: "count_correction", label: "Count correction", direction: "either" },
  { value: "other", label: "Other", direction: "either" },
];

/** The reasons under each heading of the picker. */
export const ADJUSTMENT_REASON_GROUPS: ReadonlyArray<{
  label: string;
  direction: AdjustmentDirection;
}> = [
  { label: "Adding stock", direction: "in" },
  { label: "Removing stock", direction: "out" },
  { label: "Either way", direction: "either" },
];

export function adjustmentReason(value: string | undefined) {
  return ADJUSTMENT_REASONS.find((r) => r.value === value);
}

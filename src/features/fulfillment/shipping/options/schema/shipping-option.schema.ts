import { z } from "zod";

import type {
  ShippingOption,
  ShippingOptionInput,
} from "../hooks/use-shipping-options";
import { toPickedRegion } from "../ui/region-picker";

// The API accepts at most 20 bands, the "heavier" band included.
export const MAX_WEIGHT_BANDS = 20;

const isAmount = (v: string) =>
  v.trim() !== "" && !isNaN(Number(v)) && Number(v) >= 0;

export const ShippingOptionSchema = z
  .object({
    name: z.string().min(1, "Name is required"),
    regions: z.array(
      z.object({ name: z.string(), countryCode: z.string().nullable() }),
    ),
    pricingMode: z.enum(["flat", "weight"]),
    price: z.string(),
    weightTiers: z.array(
      z.object({ maxWeightKg: z.string(), amount: z.string() }),
    ),
    hasHeavierBand: z.boolean(),
    heavierAmount: z.string(),
    freeShippingEnabled: z.boolean(),
    freeShippingThreshold: z.string(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });

    if (v.pricingMode === "flat") {
      if (!isAmount(v.price)) issue(["price"], "Enter a fee of 0 or more");
    } else {
      if (v.weightTiers.length === 0 && !v.hasHeavierBand) {
        issue(["weightTiers"], "Add at least one weight band");
      }
      const seenGrams = new Set<number>();
      v.weightTiers.forEach((t, i) => {
        const grams = Math.round(Number(t.maxWeightKg) * 1000);
        if (t.maxWeightKg.trim() === "" || isNaN(grams) || grams <= 0) {
          issue(["weightTiers", i, "maxWeightKg"], "Enter a weight above 0");
        } else if (seenGrams.has(grams)) {
          issue(["weightTiers", i, "maxWeightKg"], "Another band uses this");
        } else {
          seenGrams.add(grams);
        }
        if (!isAmount(t.amount)) {
          issue(["weightTiers", i, "amount"], "Enter a fee of 0 or more");
        }
      });
      if (v.hasHeavierBand && !isAmount(v.heavierAmount)) {
        issue(["heavierAmount"], "Enter a fee of 0 or more");
      }
    }

    if (v.freeShippingEnabled) {
      const n = Number(v.freeShippingThreshold);
      if (v.freeShippingThreshold.trim() === "" || isNaN(n) || n <= 0) {
        issue(["freeShippingThreshold"], "Enter an amount above 0");
      }
    }
  });

export type ShippingOptionValues = z.infer<typeof ShippingOptionSchema>;

export const EMPTY_BAND = { maxWeightKg: "", amount: "" };

export const emptyValues = (): ShippingOptionValues => ({
  name: "",
  regions: [],
  pricingMode: "flat",
  price: "",
  // Pre-seeded so picking "By weight" shows a band to fill straight away.
  weightTiers: [EMPTY_BAND],
  hasHeavierBand: true,
  heavierAmount: "",
  freeShippingEnabled: false,
  freeShippingThreshold: "",
});

const plainNumber = (v: string | number) => String(Number(v));

export function toFormValues(
  opt: ShippingOption,
  homeCountry: string | null,
): ShippingOptionValues {
  const tiers = opt.weightTiers ?? [];
  const capped = tiers
    .filter((t) => t.maxWeightGrams != null)
    .sort((a, b) => a.maxWeightGrams! - b.maxWeightGrams!);
  const heavier = tiers.find((t) => t.maxWeightGrams == null);
  const threshold =
    opt.freeShippingThreshold != null ? Number(opt.freeShippingThreshold) : 0;

  return {
    name: opt.name,
    regions: opt.states.map((name) =>
      toPickedRegion(name, opt.countryCode, homeCountry),
    ),
    pricingMode: opt.pricingMode ?? "flat",
    price: plainNumber(opt.price),
    weightTiers:
      tiers.length === 0
        ? [EMPTY_BAND]
        : capped.map((t) => ({
            maxWeightKg: String(t.maxWeightGrams! / 1000),
            amount: plainNumber(t.amount),
          })),
    hasHeavierBand: tiers.length === 0 || !!heavier,
    heavierAmount: heavier ? plainNumber(heavier.amount) : "",
    freeShippingEnabled: threshold > 0,
    freeShippingThreshold: threshold > 0 ? String(threshold) : "",
  };
}

export function toShippingOptionInput(
  values: ShippingOptionValues,
): ShippingOptionInput {
  // The country comes from the regions picked. An option has one
  // countryCode, so a mix of countries (or only typed-in regions) saves
  // none and coverage goes by region name alone.
  const countries = new Set(
    values.regions.flatMap((r) => (r.countryCode ? [r.countryCode] : [])),
  );

  return {
    name: values.name,
    countryCode: countries.size === 1 ? [...countries][0] : null,
    states: [...new Set(values.regions.map((r) => r.name))],
    // In weight mode the flat fee is kept as-is so switching back restores it.
    price: Number(values.price) || 0,
    pricingMode: values.pricingMode,
    // Flat mode leaves stored bands alone for the same reason.
    weightTiers:
      values.pricingMode === "weight"
        ? [
            ...values.weightTiers.map((t) => ({
              maxWeightKg: Number(t.maxWeightKg),
              amount: Number(t.amount),
            })),
            ...(values.hasHeavierBand
              ? [{ maxWeightKg: null, amount: Number(values.heavierAmount) }]
              : []),
          ]
        : undefined,
    freeShippingThreshold: values.freeShippingEnabled
      ? Number(values.freeShippingThreshold)
      : null,
  };
}

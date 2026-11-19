import { z } from "zod";
import { DIMENSION_UNIT_VALUES } from "../config/dimension-units";

export const VariantSchema = z.object({
  // ---------- Identity ----------
  title: z.string().optional().nullable(),
  sku: z.string().optional().nullable(),
  barcode: z.string().optional().nullable(),

  // ---------- Image ----------
  base64Image: z.string().optional().nullable(),

  // ---------- Pricing (store's currency) ----------
  regularPrice: z
    .string()
    .min(1, "Regular price is required")
    .refine((v) => !isNaN(Number(v)), "Must be a valid number"),

  salePrice: z
    .string()
    .optional()
    .nullable()
    .refine(
      (v) => v === null || v === "" || !isNaN(Number(v)),
      "Must be a valid number",
    ),

  costPrice: z
    .string()
    .optional()
    .nullable()
    .refine(
      (v) => v === null || v === "" || !isNaN(Number(v)),
      "Must be a valid number",
    ),

  // ---------- Dimensions ----------
  weight: z
    .string()
    .optional()
    .nullable()
    .refine(
      (v) => v === null || v === "" || !isNaN(Number(v)),
      "Must be a valid number",
    ),

  length: z
    .string()
    .optional()
    .nullable()
    .refine(
      (v) => v === null || v === "" || !isNaN(Number(v)),
      "Must be a valid number",
    ),

  width: z
    .string()
    .optional()
    .nullable()
    .refine(
      (v) => v === null || v === "" || !isNaN(Number(v)),
      "Must be a valid number",
    ),

  height: z
    .string()
    .optional()
    .nullable()
    .refine(
      (v) => v === null || v === "" || !isNaN(Number(v)),
      "Must be a valid number",
    ),

  // What length, width and height are in; weight is always kg.
  dimensionUnit: z.enum(DIMENSION_UNIT_VALUES).optional(),

  // ---------- Inventory (form strings) ----------
  stockQuantity: z
    .string()
    .optional()
    .nullable()
    .refine(
      (v) => v === null || v === "" || !isNaN(Number(v)),
      "Must be a valid number",
    ),

  lowStockThreshold: z
    .string()
    .optional()
    .nullable()
    .refine(
      (v) => v === null || v === "" || !isNaN(Number(v)),
      "Must be a valid number",
    ),

  images: z.array(z.string()).optional().nullable(),
});

export type VariantFormValues = z.infer<typeof VariantSchema>;

/**
 * What the variant dialog actually edits.
 *
 * Pricing and inventory moved into the variants table, so the dialog no
 * longer renders regularPrice — but VariantSchema still required it, and
 * a required field with no input silently fails handleSubmit: no request
 * is sent, no backend error appears, and there is nowhere on screen for
 * the message to surface. Picking only the fields the dialog owns means
 * validation can only fail on something the merchant can see.
 */
export const VariantDetailsSchema = VariantSchema.pick({
  title: true,
  sku: true,
  barcode: true,
  weight: true,
  length: true,
  width: true,
  height: true,
  dimensionUnit: true,
});

export type VariantDetailsValues = z.infer<typeof VariantDetailsSchema>;

import { z } from "zod";

export const BundleSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  regularPrice: z
    .string()
    .min(1, "Bundle price is required")
    .refine((v) => !Number.isNaN(Number(v)), "Must be a number"),
  salePrice: z
    .string()
    .optional()
    .refine(
      (v) => !v || !Number.isNaN(Number(v)),
      "Must be a number",
    ),
  sku: z.string().optional(),
});

export type BundleFormValues = z.infer<typeof BundleSchema>;

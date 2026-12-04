import { z } from "zod";

export const BundleSchema = z
  .object({
    name: z.string().min(1, "Name is required"),
    description: z.string().optional(),
    // "discount": the picks' prices less discountPercent. "fixed": one
    // price for the set, whatever is picked.
    priceMode: z.enum(["discount", "fixed"]),
    discountPercent: z
      .string()
      .refine((v) => {
        const n = Number(v || 0);
        return !Number.isNaN(n) && n >= 0 && n <= 100;
      }, "Must be a number between 0 and 100"),
    fixedPrice: z.string().optional(),
    whyYouWillLoveIt: z.string().optional(),
    howItFeelsAndLooks: z.string().optional(),
    details: z.string().optional(),
    categoryIds: z.array(z.string()).optional(),
    status: z.enum(["draft", "active", "archived"]),
  })
  .superRefine((v, ctx) => {
    if (v.priceMode === "fixed" && !(Number(v.fixedPrice) > 0)) {
      ctx.addIssue({
        code: "custom",
        path: ["fixedPrice"],
        message: "Enter the price for the set",
      });
    }
  });

export type BundleFormValues = z.infer<typeof BundleSchema>;

import { z } from "zod";

export const BundleSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  discountPercent: z
    .string()
    .min(1, "Discount is required")
    .refine((v) => {
      const n = Number(v);
      return !Number.isNaN(n) && n >= 0 && n <= 100;
    }, "Must be a number between 0 and 100"),
  whyYouWillLoveIt: z.string().optional(),
  howItFeelsAndLooks: z.string().optional(),
  details: z.string().optional(),
  categoryIds: z.array(z.string()).optional(),
});

export type BundleFormValues = z.infer<typeof BundleSchema>;

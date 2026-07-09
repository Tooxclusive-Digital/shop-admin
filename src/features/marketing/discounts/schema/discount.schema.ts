import z from "zod";

export const DiscountSchema = z
  .object({
    id: z.string().optional(),
    code: z
      .string()
      .min(1, "Code is required")
      .max(64, "Max 64 characters")
      .transform((v) => v.toUpperCase()),
    description: z.string().max(255).nullable().optional(),
    type: z.enum(["percentage", "fixed", "free_shipping"]),
    value: z.transform(Number).pipe(z.number()).optional(),
    minimumPurchaseAmount: z.transform(Number).pipe(z.number()).optional(),
    maxDiscountAmount: z.transform(Number).pipe(z.number()).optional(),
    usageLimitTotal: z.transform(Number).pipe(z.number()).optional(),
    usageLimitPerCustomer: z.transform(Number).pipe(z.number()).default(1),
    eligibility: z.enum(["all", "first_time_customer"]).default("all"),
    startsAt: z.string().nullable().optional(),
    endsAt: z.string().nullable().optional(),
    isActive: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.type !== "free_shipping" && !data.value) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Value is required for percentage and fixed discounts",
        path: ["value"],
      });
    }
    if (data.type === "percentage" && data.value != null && data.value > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Percentage cannot exceed 100",
        path: ["value"],
      });
    }
  });

export type DiscountValues = z.infer<typeof DiscountSchema>;

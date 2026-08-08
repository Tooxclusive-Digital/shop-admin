import { z } from "zod";

export const ServiceFormSchema = z
  .object({
    categoryId: z.string().optional(),
    name: z.string().min(1, "Name is required"),
    slug: z.string().optional(),
    description: z.string().optional(),
    features: z.array(z.string()).optional(),
    pricingType: z.enum(["flat", "perPerson", "fromPrice", "custom"]),
    priceMinor: z.coerce.number().int().min(0).optional(),
    currency: z.enum(["NGN", "GBP", "USD"]),
    priceSuffix: z.string().optional(),
    depositPercent: z.coerce.number().int().min(0).max(100).optional(),
    durationMinutes: z.coerce.number().int().min(1, "Required"),
    bufferBeforeMinutes: z.coerce.number().int().min(0),
    bufferAfterMinutes: z.coerce.number().int().min(0),
    minLeadTimeHours: z.coerce.number().int().min(0),
    maxAdvanceDays: z.coerce.number().int().min(1),
    maxPartySize: z.coerce.number().int().min(1),
    imageId: z.string().optional(),
    sortOrder: z.coerce.number().int().optional(),
    isActive: z.boolean(),
    isBookableOnline: z.boolean(),
  })
  .refine(
    (data) => data.pricingType === "custom" || data.priceMinor !== undefined,
    {
      message: "Price is required unless pricing type is Custom",
      path: ["priceMinor"],
    }
  );

export type ServiceFormValues = z.infer<typeof ServiceFormSchema>;

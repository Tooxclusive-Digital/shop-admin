import { z } from "zod";

export const ServiceCategoryFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().optional(),
  description: z.string().optional(),
  sortOrder: z.coerce.number().int().optional(),
  isActive: z.boolean(),
});

export type ServiceCategoryFormValues = z.infer<typeof ServiceCategoryFormSchema>;

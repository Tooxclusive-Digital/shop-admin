import { z } from "zod";

export const ServiceAddonFormSchema = z
  .object({
    name: z.string().min(1, "Name is required"),
    description: z.string().optional(),
    // Major units (e.g. 30 = £30) — converted to priceMinor at submit time,
    // same convention as the service form's own price field.
    price: z.coerce.number().min(0, "Price must be 0 or more"),
    sortOrder: z.coerce.number().int().optional(),
    isActive: z.boolean(),
    requiresText: z.boolean(),
    textLabel: z.string().optional(),
    responseType: z.enum(["text", "address", "notes"]),
    requiresAddonId: z.string().optional(),
  })
  .refine(
    (values) => !values.requiresText || !!values.textLabel?.trim(),
    {
      message: "Add a prompt for the guest to answer",
      path: ["textLabel"],
    },
  );

export type ServiceAddonFormValues = z.infer<typeof ServiceAddonFormSchema>;

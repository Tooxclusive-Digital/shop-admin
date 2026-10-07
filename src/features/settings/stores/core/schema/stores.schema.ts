import z from "zod";

export const StoreSchema = z.object({
  name: z.string().min(1, "Store name is required"),
  slug: z.string(),
  storeEmail: z
    .email("Invalid email address")
    .min(1, "Store email is required"),
  defaultCurrency: z.string().min(1, "Currency is required"),
  defaultLocale: z.string().min(1, "Locale is required"),
  isActive: z.boolean(),
  base64Image: z.string().nullable().optional(),
  coverImageAltText: z.string().max(160).nullable().optional(),
  removeImage: z.boolean().optional(),
  supportedCurrencies: z.array(z.string()).optional(),
  // Store settings only: whether supportedCurrencies is shown to shoppers.
  // Off saves an empty list; the picks are kept in the form meanwhile.
  showConvertedPrices: z.boolean().optional(),
  // Create only: the part before .salescenta.com, which becomes the new
  // store's address. Required there; the modal checks it on submit.
  subdomain: z.string().optional(),
});

export type StoreFormValues = z.infer<typeof StoreSchema>;

import { z } from "zod";

export const quoteItemSchema = z.object({
  productId: z.string().nullable(),
  variantId: z.string().nullable(),
  name: z.string().min(1, "Item name is required"),
  variantLabel: z.string().nullable(),
  attributes: z.record(z.string(), z.any()).nullable(),
  imageUrl: z.url("Invalid image URL").nullable(),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
});

export const createQuoteSchema = z.object({
  storeId: z.string("Store is required"),
  // Optional link to an existing customer record — independent of the
  // free-text fields below.
  customerId: z.string().nullable().optional(),
  customerName: z.string().min(1, "Customer name is required"),
  // A customer doesn't need an email; it's asked for when the quote is sent.
  customerEmail: z.email("Enter a valid email").optional().or(z.literal("")),
  customerNote: z.string().nullable(),
  paymentTerms: z.string().nullable(),
});

export const updateQuoteSchema = z.object({
  customerEmail: z.email("Enter a valid email").optional().or(z.literal("")),
  customerNote: z.string().optional().nullable(),
  meta: z.record(z.string(), z.any()).optional().nullable(),
  status: z
    .enum(["new", "reviewing", "converted", "finalized", "archived"])
    .optional(),
});

export type QuoteItemFormValues = z.infer<typeof quoteItemSchema>;
export type CreateQuoteFormValues = z.infer<typeof createQuoteSchema>;
export type UpdateQuoteFormValues = z.infer<typeof updateQuoteSchema>;

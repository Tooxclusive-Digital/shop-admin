import z from "zod";

export const ConvertQuoteSchema = z
  .object({
    channel: z.enum([
      "manual",
      "pos",
      "whatsapp",
      "instagram",
      "facebook",
      "tiktok",
      "chowdeck",
      "glovo",
      "jumia",
      "konga",
      "amazon",
    ]),
    currency: z.string().min(1, "Currency is required"),
    originInventoryLocationId: z.string(),
    fulfillmentModel: z.enum(["payment_first", "stock_first"]),
    customerId: z.string().nullable().optional(),
    shippingAddress: z.any().nullable().optional(),
    billingAddress: z.any().nullable().optional(),
    // How the order reaches the customer. Without it, a quote with no fee
    // for a customer with no saved address made an order nobody delivered.
    deliveryMethodType: z.enum(["shipping", "pickup", "in_store"]).nullable(),
    pickupLocationId: z.string().nullable(),
  })
  .superRefine((v, ctx) => {
    if (!v.deliveryMethodType) {
      ctx.addIssue({
        code: "custom",
        path: ["deliveryMethodType"],
        message: "Choose how it reaches the customer",
      });
    } else if (v.deliveryMethodType === "pickup" && !v.pickupLocationId) {
      ctx.addIssue({
        code: "custom",
        path: ["pickupLocationId"],
        message: "Choose a pickup location",
      });
    }
  });

export type ConvertQuoteFormValues = z.infer<typeof ConvertQuoteSchema>;

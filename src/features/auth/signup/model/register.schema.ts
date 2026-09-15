import { z } from "zod";

export const RegisterSchema = z.object({
  password: z.string().min(8, {
    message: "Password must be at least 8 characters.",
  }),
  email: z.email({
    message: "Please enter a valid email address.",
  }),
  companyName: z.string().nonempty({}),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  country: z.string().min(1, "Country is required"),
  // Required, not optional: it decides the bookings entitlement, so a
  // skipped answer would leave a services merchant without the feature
  // they signed up for and no way to tell.
  useCase: z.enum(["online-store", "catalog", "booking", "subscriptions"], {
    message: "Tell us what you'll use this for",
  }),
  terms: z.literal(true, {
    message: "You must accept the terms and conditions.",
  }),
  allowMarketingEmails: z.boolean().optional(),
});

export type RegisterValues = z.infer<typeof RegisterSchema>;

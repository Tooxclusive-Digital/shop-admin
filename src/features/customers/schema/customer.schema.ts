import z from "zod";

// The customer is who invoices and quotes bill: displayName is the name
// printed, companyName prints under it when different, and first/last name
// are the contact person. A cleared optional field is sent as "" and cleared.
export const customerDetailsSchema = z.object({
  displayName: z.string().trim().min(1, "Enter the customer's name"),
  companyName: z.string().trim().optional().or(z.literal("")),
  firstName: z.string().trim().optional().or(z.literal("")),
  lastName: z.string().trim().optional().or(z.literal("")),
  billingEmail: z.email("Enter a valid email").optional().or(z.literal("")),
  phone: z.string().trim().optional().or(z.literal("")),
  taxId: z.string().trim().optional().or(z.literal("")),
  marketingOptIn: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export type CustomerDetailsFormValues = z.infer<typeof customerDetailsSchema>;

export const customerAddressSchema = z.object({
  label: z.string().trim().optional().or(z.literal("")),
  firstName: z.string().trim().optional().or(z.literal("")),
  lastName: z.string().trim().optional().or(z.literal("")),
  line1: z.string().trim().min(1, "Address line 1 is required"),
  line2: z.string().trim().optional().or(z.literal("")),
  city: z.string().trim().optional().or(z.literal("")),
  state: z.string().trim().optional().or(z.literal("")),
  postalCode: z.string().trim().optional().or(z.literal("")),
  country: z.string().trim().optional().or(z.literal("")),
  // Internal only — drives CountrySelect/StatesSelector, stripped before
  // submit. `country` above is the readable name that actually gets saved.
  countryCode: z.string().trim().optional().or(z.literal("")),
  phone: z.string().trim().optional().or(z.literal("")),
  isDefaultBilling: z.boolean().optional(),
  isDefaultShipping: z.boolean().optional(),
  addressee: z.string().optional(),
  companyName: z.string().optional(),
});

export type CustomerAddressFormValues = z.infer<typeof customerAddressSchema>;

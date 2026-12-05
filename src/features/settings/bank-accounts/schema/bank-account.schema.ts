import z from "zod";

export const BankAccountSchema = z.object({
  id: z.string().optional(),

  label: z.string().min(1, "Required").max(64, "Max 64 characters"),

  /**
   * Paystack's bank code, set when the bank was picked from the list.
   *
   * Null for currencies Paystack doesn't cover — it lists 283 banks for NGN
   * and none for GBP — where the merchant types the bank name instead. That
   * is a supported path, not a fallback for failure.
   */
  bankCode: z.string().nullable().optional(),
  bankName: z.string().min(1, "Required").max(128, "Max 128 characters"),

  accountNumber: z
    .string()
    .min(1, "Required")
    .max(64, "Max 64 characters"),

  /** UK sort code / routing number. Shown only where Paystack verification
   * isn't available — a Nigerian NUBAN needs no equivalent, but a UK
   * customer can't transfer without one. */
  sortCode: z.string().max(32).nullable().optional(),

  /**
   * Filled from Paystack's resolve when verification is available, typed by
   * hand otherwise. Either way it's what a customer sees, so it must match
   * the real account.
   */
  accountName: z.string().min(1, "Required").max(128, "Max 128 characters"),

  /** True once Paystack confirmed the number and bank belong to this name. */
  verified: z.boolean().optional(),

  tin: z.string().max(64, "Max 64 characters").nullable().optional(),

  usableForInvoice: z.boolean(),
  usableForCheckout: z.boolean(),
  /** Card payments taken on the POS machine are recorded into this one. */
  defaultForCard: z.boolean(),

  instructions: z.string().max(1000).nullable().optional(),
  requireProof: z.boolean(),
});

export type BankAccountValues = z.infer<typeof BankAccountSchema>;

export const EMPTY_BANK_ACCOUNT: BankAccountValues = {
  label: "",
  bankCode: null,
  bankName: "",
  accountNumber: "",
  sortCode: "",
  accountName: "",
  verified: false,
  tin: "",
  // Invoices are what bank accounts were originally for, so that's on by
  // default; checkout is opt-in because it puts the account in front of every
  // customer, which is a bigger decision.
  usableForInvoice: true,
  usableForCheckout: false,
  defaultForCard: false,
  instructions: "",
  requireProof: true,
};

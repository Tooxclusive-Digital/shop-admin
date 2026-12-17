export type PaymentMethod =
  | "bank_transfer"
  | "cash"
  | "pos"
  | "card_manual"
  | "other"
  | "store_credit";
export type PaymentStatus =
  "pending" | "confirmed" | "failed" | "cancelled" | "succeeded";

export type Payment = {
  id: string;
  companyId: string;

  orderId?: string | null;
  orderNumber?: string | null;
  invoiceId?: string | null;

  // Who paid: the invoice's Bill To, else the linked customer, else the
  // name on a guest order's address.
  customerId?: string | null;
  customerName?: string | null;

  method: PaymentMethod;
  status: PaymentStatus;

  currency: string;
  amountMinor: number;

  reference?: string | null;

  /** The merchant's bank account it went into, when known. */
  bankAccountId?: string | null;
  bankAccountLabel?: string | null;
  bankAccountBankName?: string | null;

  provider?: string | null; // "paystack"
  providerRef?: string | null;
  providerEventId?: string | null;

  receivedAt?: string | null;
  confirmedAt?: string | null;

  createdByUserId?: string | null;
  confirmedByUserId?: string | null;

  meta?: unknown;
  createdAt: string;
};

export type ListPaymentsParams = {
  invoiceId?: string;
  orderId?: string;
  /** Order #, invoice #, reference or customer name. */
  q?: string;
  limit?: number;
  offset?: number;
  storeId?: string | null;
  /** Only payments from this location (and those with none). */
  locationId?: string;
};

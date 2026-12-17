/* eslint-disable @typescript-eslint/no-explicit-any */
export type InvoiceStatus =
  | "draft"
  | "issued"
  | "partially_paid"
  | "paid"
  | "void"
  | "overdue";

export type Invoice = {
  id: string;
  type?: string; // "invoice" | "credit_note" etc
  number?: string | null;

  status: InvoiceStatus;
  currency: string;

  subtotalMinor: number;
  taxMinor: number;
  totalMinor: number;

  paidMinor: number;
  balanceMinor: number;

  storeId?: string | null;
  orderId?: string | null;

  issuedAt?: string | null;
  dueAt?: string | null;
  createdAt?: string;
  updatedAt?: string;

  meta?: any;
  /** The customer the list shows (the order's, else the invoice's own);
   * null when there is none or it was deleted. List rows only. */
  customerId?: string | null;
  // Resolved at issuance from the linked customer + address; may be null
  // on drafts, or a generic placeholder on manual invoices with no
  // customer attached.
  customerSnapshot?: {
    name?: string;
    // Contact person from the address's "Attention" field, printed as "Attn:".
    attention?: string;
    email?: string;
    phone?: string;
    taxId?: string;
    companyName?: string;
    address?: {
      line1?: string;
      line2?: string;
      city?: string;
      state?: string;
      country?: string;
      postalCode?: string;
    } | null;
  } | null;
};

export type InvoiceLine = {
  id: string;
  invoiceId: string;
  orderId?: string | null;

  position: number;
  description: string;
  quantity: number;

  productId?: string | null;
  variantId?: string | null;

  unitPriceMinor: number;
  discountMinor: number;

  lineNetMinor: number;
  taxMinor: number;
  lineTotalMinor: number;

  taxId?: string | null;
  taxName?: string | null;
  taxRateBps: number;
  taxInclusive: boolean;

  taxExempt: boolean;
  taxExemptReason?: string | null;

  meta?: any;
};

export type InvoiceWithLines = {
  invoice: Invoice;
  lines: InvoiceLine[];
  /** On a credit note: the invoice it credits. */
  creditedInvoice?: { id: string; number: string | null } | null;
  /** On an invoice: the credit notes against it (returns, refunds). */
  creditNotes?: {
    id: string;
    number: string | null;
    totalMinor: number;
    issuedAt: string | null;
  }[];
};

export type PaymentMethod =
  | "bank_transfer"
  | "cash"
  | "pos"
  | "card_manual"
  | "other"
  | "store_credit";

export type RecordInvoicePaymentInput = {
  amount: number; // MAJOR units
  currency: string;
  method: PaymentMethod;
  reference?: string;
  meta?: any;
  /** Keep anything paid beyond the balance as the customer's store credit. */
  creditExtra?: boolean;
  /** The bank account it went into. */
  bankAccountId?: string | null;

  evidenceDataUrl?: string; // data:<mime>;base64,...
  evidenceFileName?: string;
  evidenceNote?: string;
};

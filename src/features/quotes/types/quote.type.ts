// features/quotes/types/quote.type.ts
export type QuoteStatus =
  "new" | "in_progress" | "converted" | "archived" | "all";

export type QuoteItem = {
  id: string;
  quoteRequestId: string;
  productId: string | null;
  variantId: string | null;

  nameSnapshot: string;
  variantSnapshot: string | null;
  /** The variant's size, "L 200 × W 180 × H 30 cm"; null for a custom
   *  line or a variant without one. Missing from older backends. */
  dimensions?: string | null;
  attributes: Record<string, string> | null;

  imageUrl: string | null;
  quantity: number;
  position: number;

  // Despite the "Minor" name, this stores plain naira (major units) — see
  // the note in quote-items-card.tsx.
  unitPriceMinor: number | null;
  discountMinor: number | null;
  lineNote: string | null;

  taxId: string | null;
  taxName: string | null;
  taxRateBps: number;
  taxInclusive: boolean;
  taxExempt: boolean;
  taxMinor: number;
  lineNetMinor: number;
  lineTotalMinor: number;

  createdAt: string;
  deletedAt: string | null;
  name: string;
};

export type Quote = {
  id: string;
  companyId: string;
  storeId: string;
  quoteNumber: string | null;
  status: QuoteStatus;
  customerId: string | null;
  customerEmail: string | null;
  customerName: string;
  customerNote: string | null;
  paymentTerms: string | null;
  /** The Follow-ups deal it was made for, if any. */
  dealId?: string | null;

  meta: unknown | null;

  expiresAt: string | null;
  /** When the quote was last emailed to the customer from the admin. */
  sentAt: string | null;
  archivedAt: string | null;

  convertedInvoiceId: string | null;
  convertedOrderId: string | null;

  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  zohoEstimateId: string | null;
  zohoEstimateNumber: string | null;

  currency: string | null;

  // Zoho-style header totals (minor units — see backend recalc for scale
  // notes; these are computed/stored server-side, read-only from the UI).
  subtotalMinor: number;
  discountMinor: number;
  discountPercent: string | number;
  shippingMinor: number;
  taxMinor: number;
  adjustmentMinor: number;
  totalMinor: number;
  taxInclusive: boolean;
};

export type QuoteWithItems = Quote & { items: QuoteItem[] };

// features/quotes/types/quote.type.ts
export type ListQuotesParams = {
  storeId: string; // REQUIRED by backend DTO
  search?: string;
  status?: QuoteStatus;
  includeArchived?: boolean;
  /** Only quotes from this location (and those with none). */
  locationId?: string;
  limit?: number;
  offset?: number;
};

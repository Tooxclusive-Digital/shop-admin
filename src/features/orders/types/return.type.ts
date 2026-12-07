// features/orders/types/return.type.ts
//
// Mirrors the backend's Return/ReturnItem/ExchangeItem shapes — see
// docs/pos-gaps/refund-plan.md and returns.service.ts /
// return-items.schema.ts / exchange-items.schema.ts for the source of
// truth.

export type ReturnStatus =
  | "requested"
  | "open"
  | "closed"
  | "declined"
  | "cancelled";

export type ReturnItemDisposition =
  | "restocked"
  | "missing"
  | "discarded"
  | "other";

export type ReturnItemResolution =
  | "refund"
  | "exchange"
  | "store_credit"
  | "none";

export type ExchangeItem = {
  id: string;
  returnItemId: string;
  variantId: string;
  quantity: number;
  exchangeOrderId: string | null;
  createdAt: string;
};

export type ReturnItem = {
  id: string;
  returnId: string;
  orderItemId: string;
  quantity: number;
  reason: string | null;
  disposition: ReturnItemDisposition | null;
  restockLocationId: string | null;
  resolution: ReturnItemResolution | null;
  refundAmountMinor: number | null;
  createdAt: string;
};

export type Return = {
  id: string;
  companyId: string;
  storeId: string;
  orderId: string;
  status: ReturnStatus;
  requestedByUserId: string | null;
  reason: string | null;
  note: string | null;
  processedByUserId: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: ReturnItem[];
};

export type RequestReturnLineInput = {
  orderItemId: string;
  quantity: number;
  reason?: string;
};

export type RequestReturnInput = {
  items: RequestReturnLineInput[];
  reason?: string;
  note?: string;
};

export type ProcessReturnLineInput = {
  returnItemId: string;
  disposition: ReturnItemDisposition;
  restockLocationId?: string;
  resolution: ReturnItemResolution;
  exchange?: { variantId: string; quantity: number };
};

export type ProcessReturnInput = {
  items: ProcessReturnLineInput[];
  /** An exchange that costs less than what came back: the rest goes on
   * the customer's store credit (default) or back as a refund. */
  exchangeRemainder?: "store_credit" | "refund";
  /** Where an exchange's replacement ships from; left out, wherever it's
   * in stock. */
  exchangeLocationId?: string;
};

// A refund can also stand alone (no return involved) — see RefundsService.
export type RefundLine = {
  id: string;
  refundId: string;
  orderItemId: string;
  quantity: number;
  amountMinor: number;
  createdAt: string;
};

export type Refund = {
  id: string;
  companyId: string;
  storeId: string;
  orderId: string;
  paymentId: string | null;
  initiatedByUserId: string | null;
  reason: string;
  note: string | null;
  amountMinor: number;
  restockLocationId: string | null;
  createdAt: string;
  items: RefundLine[];
};

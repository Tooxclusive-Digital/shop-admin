export type POSVariant = {
  id: string;
  title: string | null;
  sku: string | null;
  barcode: string | null;
  productName: string | null;
  imageUrl: string | null;
  suggestedUnitPrice: number | null;
  available: number;
  label: string;
  categoryIds: string[];
  /** A bundle: `id` is its placeholder variant; tapping asks for picks. */
  isBundle?: boolean;
  bundleProductId?: string;
};

export type POSCartLine = {
  variantId: string;
  variant: POSVariant;
  quantity: number;
  /** Overrides suggestedUnitPrice when the cashier edits the line price
   * directly — kept separate so the original suggested price is never
   * lost if they clear the override. */
  unitPriceOverride: number | null;
  /** A bundle line: its picks. `variantId` is then a key unique to these
   * picks, and `variant.title` describes them. */
  bundle?: {
    bundleProductId: string;
    selections: {
      componentProductId: string;
      variantId: string;
      quantity: number;
    }[];
  };
};

export type POSCustomItem = {
  name: string;
  quantity: number;
  unitPrice: number;
  note?: string | null;
};

export type POSDiscount = {
  label: string;
  amount: number;
};

/** A sale put aside mid-ring-up so the till can serve someone else (see
 * useParkedSales). */
export type POSParkedSale = {
  id: string;
  parkedAt: number;
  cart: POSCartLine[];
  customItems: POSCustomItem[];
  discounts: POSDiscount[];
  shippingFee: number;
  customerId: string | null;
  /** Kept so the list can name the sale without a customer fetch per row. */
  customerLabel: string | null;
  total: number;
};

export type POSPaymentMethod = "cash" | "pos_machine" | "bank_transfer";

export type POSCheckoutPayload = {
  storeId: string;
  originInventoryLocationId: string;
  currency?: string;
  applyVat: boolean;
  items: { variantId: string; quantity: number; unitPrice?: number | null }[];
  /** Bundles, each with the variants picked for it. */
  bundleItems?: {
    bundleProductId: string;
    quantity: number;
    selections: {
      componentProductId: string;
      variantId: string;
      quantity: number;
    }[];
    unitPrice?: number | null;
  }[];
  customItems: POSCustomItem[];
  discounts: POSDiscount[];
  paymentMethod: POSPaymentMethod;
  customerId?: string | null;
  note?: string | null;
  fulfillmentModel?: "stock_first" | "payment_first";
  /** Applied via the same OrdersService.updateShippingFee path the
   * standalone order's shipping-fee editor uses, folded into the one
   * checkout call instead of a follow-up PATCH. */
  shippingFee?: number;
  /** Payment First: a deposit or the whole total taken now (major). */
  amountPaid?: number;
  /** Payment First: hold the order's stock at the till's location. */
  holdStock?: boolean;
  /** Paid from the customer's store credit first (major); needs
   * customerId. */
  storeCreditAmount?: number;
};

// Matches POSService.getPosTax's return shape — the real tax the till
// will actually apply for a store (store-specific, falling back to the
// company default), replacing a hardcoded 7.5% guess on the frontend.
export type POSTax = {
  id: string;
  name: string;
  rateBps: number;
  isInclusive: boolean;
};

// Matches POSService.checkout's actual return shape (see pos.service.ts)
// — id/status/total previously didn't exist on the real response at
// all, so this type was never a reliable guide to what came back.
export type POSOrder = {
  orderId: string;
  orderNumber: string;
  // Null when the Invoicing plugin is off — no invoice is created.
  invoiceId: string | null;
  paymentId: string | null;
  receiptId: string | null;
  receiptNumber: string | null;
  totalMinor: number;
  totalMajor: number;
  currency: string;
  fulfillmentModel: "stock_first" | "payment_first";
  /** Payment First only: what was taken at the counter, and what's left. */
  amountPaidMajor?: number;
  balanceMajor?: number;
  /** What the customer's store credit paid (major). */
  storeCreditMajor?: number;
  /** Payment First only: whether the stock was held, and what's short. */
  stockHeld?: boolean;
  holdShortfalls?: {
    variantId: string;
    quantity: number;
    name: string | null;
  }[];
  holdError?: string | null;
};

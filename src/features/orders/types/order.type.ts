/* eslint-disable @typescript-eslint/no-explicit-any */

export type OrderStatus =
  | "pending_payment"
  | "pending_whatsapp"
  | "paid"
  | "cancelled"
  | "fulfilled"
  | "draft"
  | "lay_buy"
  | "awaiting_dispatch"
  | "refunded"
  // Set by RefundsService/ReturnsService when some but not all of an
  // order's lines have been refunded — see docs/pos-gaps/refund-plan.md.
  | "partially_refunded";

export type OrderChannel = "online" | "pos" | string;

export type OrderEvent = {
  id: string;
  type: string;
  fromStatus: string | null;
  toStatus: string | null;
  actorUserId: string | null;
  /** Who did it; null for what no staff member did. */
  actorName?: string | null;
  ipAddress: string | null;
  message: string | null;
  meta: any | null;
  createdAt: string;
};

export type Order = {
  id: string;
  orderNumber: string;
  storeId: string | null;
  customerId?: string | null;
  status: OrderStatus;
  channel: OrderChannel;
  /** Rung up at a till. Stays when the channel is put right later (a
   *  WhatsApp customer sold at the till). */
  soldAtTill?: boolean;
  currency: string;
  sourceType: string;
  /** Set on orders a checkout made (the website, WhatsApp checkout). */
  checkoutId?: string | null;
  /** Delivery, Pickup or In store; null until someone decides. */
  deliveryMethodType?: "shipping" | "pickup" | "in_store" | null;
  /** Its delivery's status, on list rows: "delivered" once handed over. */
  deliveryStatus?: string | null;
  shippingMethodLabel?: string | null;
  pickupLocationId?: string | null;

  // money strings (per your backend)
  subtotal?: string;
  discountTotal?: string;
  taxTotal?: string;
  shippingTotal?: string;
  total?: string;

  shippingAddress?: any | null;
  billingAddress?: any | null;

  fulfillmentModel?: "stock_first" | "payment_first" | null;
  /** The order holds stock now. For Payment First, set by Hold stock. */
  stockHeld?: boolean;
  originInventoryLocationId?: string | null;
  originLocationName?: string | null;
  /** Stock held for this order away from where it ships from, by
   * location: the team brings it there before sending. */
  gather?: OrderGather[];

  createdAt?: string;
  updatedAt?: string;

  // Added to each row by the list endpoint (enrichOrderRows).
  customerName?: string | null;
  itemCount?: number;
};

export type ListOrdersParams = {
  limit?: number;
  offset?: number;
  search?: string;
  status?: OrderStatus;
  channel?: OrderChannel;
  storeId?: string | null;
  /** Only orders from this location (and those with none). */
  locationId?: string;
  /** Only this customer's orders. */
  customerId?: string;
};

export type OrderItem = {
  id: string;
  orderId: string;
  productId?: string | null;
  variantId?: string | null;
  sku?: string | null;
  name: string;
  quantity: number;
  unitPrice: any;
  lineTotal: any;
  metadata?: any;
  isCustom?: boolean;

  // How much of this line has been refunded / claimed by a return —
  // used to compute what's still returnable (see start-return-sheet.tsx).
  // Returned ≠ refunded: a returned unit can be exchanged instead.
  refundedQuantity?: number;
  refundedAmountMinor?: number;
  returnedQuantity?: number;
};

/** An address shaped like the order's own (GET /orders/:id). */
export type OrderAddress = {
  customerAddressId?: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  address1?: string | null;
  address2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
};

/** The order's customer, sent with the order details. */
export type OrderCustomer = {
  id: string;
  displayName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  companyName?: string | null;
  email?: string | null;
  phone?: string | null;
  defaultShippingAddress?: OrderAddress | null;
  defaultBillingAddress?: OrderAddress | null;
};

export type OrderWithItems = Order & {
  items: OrderItem[];
  events?: OrderEvent[];
  customer?: OrderCustomer | null;
};

/** Stock to bring to where an order ships from, held at one location. */
export type OrderGather = {
  locationId: string;
  locationName: string;
  items: { variantId: string; name: string; quantity: number }[];
};

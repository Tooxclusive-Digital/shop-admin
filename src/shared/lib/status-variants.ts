import type { VariantProps } from "class-variance-authority";
import type { badgeVariants } from "@/shared/ui/badge";

export type BadgeVariant = NonNullable<
  VariantProps<typeof badgeVariants>["variant"]
>;

function buildMap<K extends string>(
  map: Record<K, BadgeVariant>,
): Record<string, BadgeVariant> {
  return map;
}

// Orders — used by order-columns, orders-mobile-row, order-details-client
export const ORDER_STATUS_VARIANT = buildMap({
  paid: "success",
  fulfilled: "success",
  awaiting_dispatch: "info",
  lay_buy: "warning",
  pending_payment: "warning",
  pending_whatsapp: "warning",
  draft: "muted",
  refunded: "danger",
  cancelled: "danger",
  partially_refunded: "warning",
  // Older orders a delivery closed; new ones stay fulfilled.
  completed: "success",
  dispatched: "success",
});

export const ORDER_STATUS_LABEL: Record<string, string> = {
  paid: "Paid",
  fulfilled: "Fulfilled",
  awaiting_dispatch: "Awaiting dispatch",
  lay_buy: "Lay-buy",
  pending_payment: "Pending",
  pending_whatsapp: "Pending",
  draft: "Draft",
  refunded: "Refunded",
  cancelled: "Cancelled",
  partially_refunded: "Partially refunded",
  completed: "Delivered",
  dispatched: "Dispatched",
};

export function getOrderStatusVariant(status: string): BadgeVariant {
  return ORDER_STATUS_VARIANT[status] ?? "muted";
}

/**
 * The order's status as shown on a badge. A status this list doesn't know
 * reads as itself, never as a different one. (A delivered order stays
 * Fulfilled; DeliveredMark says it arrived.)
 */
export function getOrderStatusLabel(status: string): string {
  if (ORDER_STATUS_LABEL[status]) return ORDER_STATUS_LABEL[status];
  const words = (status ?? "").replaceAll("_", " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : "Unknown";
}

// Returns — used by order-returns-card, process-return-sheet
export const RETURN_STATUS_VARIANT = buildMap({
  requested: "warning",
  open: "warning",
  closed: "success",
  declined: "danger",
  cancelled: "muted",
});

export const RETURN_STATUS_LABEL: Record<string, string> = {
  requested: "Requested",
  open: "Requested",
  closed: "Processed",
  declined: "Declined",
  cancelled: "Cancelled",
};

export function getReturnStatusVariant(status: string): BadgeVariant {
  return RETURN_STATUS_VARIANT[status] ?? "muted";
}

export function getReturnStatusLabel(status: string): string {
  return RETURN_STATUS_LABEL[status] ?? status;
}

// Invoices — used by invoice-columns, invoices-mobile-row
export const INVOICE_STATUS_VARIANT = buildMap({
  issued: "primary",
  paid: "success",
  partially_paid: "warning",
  overdue: "danger",
  draft: "muted",
  void: "danger",
});

export function getInvoiceStatusVariant(status: string): BadgeVariant {
  return INVOICE_STATUS_VARIANT[status] ?? "muted";
}

export const INVOICE_STATUS_LABEL: Record<string, string> = {
  issued: "Issued",
  paid: "Paid",
  partially_paid: "Partial",
  overdue: "Overdue",
  draft: "Draft",
  void: "Void",
};

export function getInvoiceStatusLabel(status: string): string {
  return INVOICE_STATUS_LABEL[status] ?? status;
}

// Quotes — used by quote-columns, quotes-mobile-row, quote-details, quote-details-sheet
export const QUOTE_STATUS_VARIANT = buildMap({
  new: "info",
  in_progress: "warning",
  converted: "success",
  archived: "muted",
});

export function getQuoteStatusVariant(status: string): BadgeVariant {
  return QUOTE_STATUS_VARIANT[status] ?? "muted";
}

export const QUOTE_STATUS_LABEL: Record<string, string> = {
  new: "New",
  in_progress: "In Progress",
  converted: "Converted",
  archived: "Archived",
};

export function getQuoteStatusLabel(status: string): string {
  return QUOTE_STATUS_LABEL[status] ?? status;
}

// Subscriptions — used by subscription/ui/status-badge
export const SUBSCRIPTION_STATUS_VARIANT = buildMap({
  active: "success",
  trialing: "info",
  past_due: "warning",
  cancelled: "danger",
  expired: "danger",
});

export function getSubscriptionStatusVariant(status: string): BadgeVariant {
  return SUBSCRIPTION_STATUS_VARIANT[status] ?? "muted";
}

// Payments — used by payment-columns
export const PAYMENT_STATUS_VARIANT = buildMap({
  succeeded: "success",
  confirmed: "success",
  pending: "warning",
  failed: "danger",
  cancelled: "danger",
  reversed: "danger",
});

export function getPaymentStatusVariant(status: string): BadgeVariant {
  return PAYMENT_STATUS_VARIANT[status] ?? "muted";
}

// Products — used by product-columns, category-products
export const PRODUCT_STATUS_VARIANT = buildMap({
  active: "success",
  draft: "muted",
  archived: "danger",
});

export function getProductStatusVariant(status: string): BadgeVariant {
  return PRODUCT_STATUS_VARIANT[status] ?? "muted";
}

// Dispatches — used by dispatches-columns
export const DISPATCH_STATUS_VARIANT = buildMap({
  pending: "warning",
  dispatched: "success",
  cancelled: "danger",
});

export function getDispatchStatusVariant(status: string): BadgeVariant {
  return DISPATCH_STATUS_VARIANT[status] ?? "muted";
}

export const DISPATCH_STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  dispatched: "Dispatched",
  cancelled: "Cancelled",
};

export function getDispatchStatusLabel(status: string): string {
  return DISPATCH_STATUS_LABEL[status] ?? status;
}

// Deliveries by the store's own riders — the Deliveries page and the
// order page's delivery panel.
export const DELIVERY_STATUS_VARIANT = buildMap({
  waiting: "muted",
  ready: "info",
  out: "warning",
  delivered: "success",
  failed: "danger",
  cancelled: "danger",
});

export function getDeliveryStatusVariant(status: string): BadgeVariant {
  return DELIVERY_STATUS_VARIANT[status] ?? "muted";
}

export const DELIVERY_STATUS_LABEL: Record<string, string> = {
  waiting: "Being packed",
  ready: "Ready",
  out: "Out for delivery",
  delivered: "Delivered",
  failed: "Couldn't deliver",
  cancelled: "Cancelled",
};

export function getDeliveryStatusLabel(status: string): string {
  return DELIVERY_STATUS_LABEL[status] ?? status;
}

// Inventory transfers — used by invertory-transfer-column
export const TRANSFER_STATUS_VARIANT = buildMap({
  requested: "info",
  pending: "muted",
  in_transit: "warning",
  partially_received: "warning",
  completed: "success",
  cancelled: "danger",
});

// The backend's names are kept from before the steps: pending is a draft,
// completed is received (docs/transfers/plan.md).
const TRANSFER_STATUS_LABEL: Record<string, string> = {
  requested: "Requested",
  pending: "Draft",
  in_transit: "In transit",
  partially_received: "Partly received",
  completed: "Received",
  cancelled: "Cancelled",
};

export function getTransferStatusVariant(status: string): BadgeVariant {
  return TRANSFER_STATUS_VARIANT[status] ?? "muted";
}

export function getTransferStatusLabel(status: string): string {
  return (
    TRANSFER_STATUS_LABEL[status] ??
    status.charAt(0).toUpperCase() + status.slice(1)
  );
}

// Stock counts — the Stock counts list and a count's page. Open is a
// count still being taken; completed is applied to stock.
export const STOCK_COUNT_STATUS_VARIANT = buildMap({
  open: "warning",
  completed: "success",
  cancelled: "muted",
});

const STOCK_COUNT_STATUS_LABEL: Record<string, string> = {
  open: "In progress",
  completed: "Applied",
  cancelled: "Cancelled",
};

export function getStockCountStatusVariant(status: string): BadgeVariant {
  return STOCK_COUNT_STATUS_VARIANT[status] ?? "muted";
}

export function getStockCountStatusLabel(status: string): string {
  return STOCK_COUNT_STATUS_LABEL[status] ?? status;
}

// Stock/inventory movements — used by ledger-columns, ledger-mobile-row
export const MOVEMENT_TYPE_VARIANT = buildMap({
  fulfill: "danger",
  pos_deduct: "danger",
  reserve: "warning",
  release: "muted",
  transfer_out: "muted",
  transfer_in: "info",
  adjustment: "warning",
});

export const MOVEMENT_TYPE_LABEL: Record<string, string> = {
  fulfill: "Deducted",
  pos_deduct: "Deducted",
  reserve: "Reserved",
  release: "Released",
  transfer_out: "Transfer Out",
  transfer_in: "Transfer In",
  adjustment: "Adjustment",
};

export function getMovementTypeVariant(type: string): BadgeVariant {
  return MOVEMENT_TYPE_VARIANT[type] ?? "muted";
}

export function getMovementTypeLabel(type: string): string {
  return MOVEMENT_TYPE_LABEL[type] ?? type;
}

// Team member / user account status — used by users-columns, users-mobile-row
export const USER_STATUS_VARIANT = buildMap({
  active: "success",
  invited: "warning",
  inactive: "muted",
});

export const USER_STATUS_LABEL: Record<string, string> = {
  active: "Active",
  invited: "Invited",
  inactive: "Inactive",
};

export function getUserStatusVariant(status: string): BadgeVariant {
  return USER_STATUS_VARIANT[status] ?? "muted";
}

export function getUserStatusLabel(status: string): string {
  return USER_STATUS_LABEL[status] ?? "Inactive";
}

// Generic active/inactive — used by tax rates, pickup/inventory locations,
// product categories, review approval, loyalty program toggle
export function getActiveInactiveVariant(
  active: boolean | undefined | null,
): BadgeVariant {
  return active ? "success" : "muted";
}

// Marketing campaigns — used by campaigns-client, campaign-detail-client
export const CAMPAIGN_STATUS_VARIANT = buildMap({
  draft: "muted",
  scheduled: "info",
  sending: "warning",
  sent: "success",
  failed: "danger",
});

export function getCampaignStatusVariant(status: string): BadgeVariant {
  return CAMPAIGN_STATUS_VARIANT[status] ?? "muted";
}

// Discount status — used by discount-columns (active/inactive/expired)
export function getDiscountStatusVariant(opts: {
  isActive: boolean;
  isExpired: boolean;
}): BadgeVariant {
  if (opts.isExpired) return "muted";
  return opts.isActive ? "success" : "muted";
}

// Discount redemptions — used by discount-redemptions-sheet
export const REDEMPTION_STATUS_VARIANT = buildMap({
  confirmed: "success",
  reserved: "warning",
  released: "muted",
});

export function getRedemptionStatusVariant(status: string): BadgeVariant {
  return REDEMPTION_STATUS_VARIANT[status] ?? "muted";
}

// Credit transaction type — used by credits-client
export const CREDIT_TRANSACTION_VARIANT = buildMap({
  topup: "success",
  refund: "success",
  send: "danger",
  adjustment: "warning",
});

export function getCreditTransactionVariant(type: string): BadgeVariant {
  return CREDIT_TRANSACTION_VARIANT[type] ?? "muted";
}

// Abandoned cart recovery email — used by abandoned-carts-columns/mobile-row
export function getRecoveryEmailVariant(sent: boolean): BadgeVariant {
  return sent ? "success" : "muted";
}

// Product review approval — used by review-columns, reviews-mobile-row
export function getReviewStatusVariant(approved: boolean): BadgeVariant {
  return approved ? "success" : "warning";
}

// Subscription/billing transaction status — used by billing-history
export const BILLING_STATUS_VARIANT = buildMap({
  paid: "success",
  pending: "warning",
  failed: "danger",
  refunded: "muted",
});

export function getBillingStatusVariant(status: string): BadgeVariant {
  return BILLING_STATUS_VARIANT[status] ?? "muted";
}

// Paystack payouts — used by payout-columns, payouts-mobile-row, payout-detail-client
export const PAYOUT_STATUS_VARIANT = buildMap({
  success: "success",
  processing: "info",
  pending: "warning",
  // A SalesCenta (wallet) payout waiting for SalesCenta to send it.
  pending_approval: "warning",
  failed: "danger",
});

export const PAYOUT_STATUS_LABEL: Record<string, string> = {
  success: "Paid",
  processing: "Processing",
  pending: "Pending",
  pending_approval: "Scheduled",
  failed: "Failed",
};

export function getPayoutStatusVariant(status: string): BadgeVariant {
  return PAYOUT_STATUS_VARIANT[status] ?? "muted";
}

export function getPayoutStatusLabel(status: string): string {
  return PAYOUT_STATUS_LABEL[status] ?? status;
}

// Theme status — used by theme-card, theme-live-badge (two related sub-domains)
export function getThemeCardVariant(opts: {
  disabled: boolean;
  selected: boolean;
}): BadgeVariant {
  if (opts.disabled) return "muted";
  return opts.selected ? "success" : "warning";
}

export function getThemeLiveVariant(opts: {
  isLoading: boolean;
  isError: boolean;
  isLive: boolean;
}): BadgeVariant {
  if (opts.isError) return "danger";
  if (opts.isLoading) return "muted";
  return opts.isLive ? "success" : "muted";
}

// Blog posts — used by blog-posts-column, blog-posts-mobile-row
export const BLOG_POST_STATUS_VARIANT = buildMap({
  draft: "muted",
  published: "success",
});

export function getBlogPostStatusVariant(status: string): BadgeVariant {
  return BLOG_POST_STATUS_VARIANT[status] ?? "muted";
}

export const BLOG_POST_STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  published: "Published",
};

export function getBlogPostStatusLabel(status: string): string {
  return BLOG_POST_STATUS_LABEL[status] ?? status;
}

// Payment method connection status — used by payment-methods.client
export function getConnectionStatusVariant(connected: boolean): BadgeVariant {
  return connected ? "success" : "warning";
}

// Global search — spans orders, invoices, quotes, customers
export const SEARCH_STATUS_VARIANT: Record<string, BadgeVariant> = {
  ...ORDER_STATUS_VARIANT,
  ...INVOICE_STATUS_VARIANT,
  ...QUOTE_STATUS_VARIANT,
  on_hold: "warning",
  accepted: "info",
};

export function getSearchStatusVariant(status: string): BadgeVariant {
  return SEARCH_STATUS_VARIANT[status] ?? "muted";
}

/**
 * A status as a page's top stripe, in its badge's colour: a 3px top border
 * on the record's main card or band, like the stages on the Follow-ups
 * board, so the state reads before the badge does.
 */
const VARIANT_BAR: Partial<Record<BadgeVariant, string>> = {
  success: "border-t-emerald-500",
  warning: "border-t-amber-500",
  pending: "border-t-amber-500",
  danger: "border-t-rose-500",
  destructive: "border-t-rose-500",
  primary: "border-t-sky-500",
  info: "border-t-sky-500",
  muted: "border-t-slate-300 dark:border-t-slate-600",
};

export function statusBar(variant: BadgeVariant): string {
  return VARIANT_BAR[variant] ?? "border-t-border";
}

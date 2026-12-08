const PAYMENT_METHOD_LABEL: Record<string, string> = {
  bank_transfer: "Bank Transfer",
  cash: "Cash",
  pos: "POS Machine",
  gateway: "Gateway",
  manual: "Manual",
  card_manual: "Card",
  other: "Other",
  store_credit: "Store credit",
  // Paid with items returned on an exchange (its credit note).
  exchange_credit: "Exchange credit",
};

/** "bank_transfer" -> "Bank Transfer". Never shows the stored value. */
export function paymentMethodLabel(method?: string | null) {
  if (!method) return "—";
  if (PAYMENT_METHOD_LABEL[method]) return PAYMENT_METHOD_LABEL[method];
  const words = method.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

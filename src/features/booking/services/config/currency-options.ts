// Currencies supported for service pricing. Kept intentionally small for
// now — extend if/when more markets need booking support.
export const SERVICE_CURRENCY_OPTIONS = [
  { value: "NGN", label: "Naira", symbol: "₦" },
  { value: "GBP", label: "Pound", symbol: "£" },
  { value: "USD", label: "Dollar", symbol: "$" },
] as const;

export type ServiceCurrencyCode = (typeof SERVICE_CURRENCY_OPTIONS)[number]["value"];

export function currencySymbol(code: string): string {
  return SERVICE_CURRENCY_OPTIONS.find((c) => c.value === code)?.symbol ?? code;
}

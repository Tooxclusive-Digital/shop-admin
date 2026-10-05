// The only currencies shoppers can view prices in and pay in: ones
// SalesCenta's Stripe charges. Mirrors DISPLAY_CURRENCIES in the backend
// (domains/fx), which ignores anything else a store has saved.
export const DISPLAY_CURRENCIES = ["USD", "GBP", "EUR", "CAD"];

/** The currencies a store offers besides its own, as the backend reads them. */
export function offeredCurrencies(
  defaultCurrency: string | null | undefined,
  supported: readonly string[] | null | undefined,
): string[] {
  const own = (defaultCurrency ?? "NGN").toUpperCase();
  return Array.from(
    new Set((supported ?? []).map((c) => c.toUpperCase())),
  ).filter((c) => c !== own && DISPLAY_CURRENCIES.includes(c));
}

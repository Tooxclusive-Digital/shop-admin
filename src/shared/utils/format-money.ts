import { useStoreScope } from "@/lib/providers/store-scope-provider";

// Intl.NumberFormat with the runtime's default locale (or `undefined`)
// silently prints the raw ISO code instead of a symbol for currencies the
// locale doesn't recognize — e.g. `undefined`/`en-US` renders NGN as
// "NGN 90.00" instead of "₦90.00", while GBP/USD are fine either way
// (verified empirically, not documented behavior to rely on). Pin a home
// locale per currency so the symbol always resolves correctly regardless
// of the browser/server's own locale.
const CURRENCY_LOCALES: Record<string, string> = {
  NGN: "en-NG",
  GHS: "en-GH",
  KES: "en-KE",
  ZAR: "en-ZA",
  GBP: "en-GB",
  USD: "en-US",
  EUR: "en-IE",
  CAD: "en-CA",
  AUD: "en-AU",
};

function localeFor(currency: string): string | undefined {
  return CURRENCY_LOCALES[currency];
}

/**
 * Raw Intl.NumberFormat instance with the same locale-pinning as the rest
 * of this module. Only for call sites that need the formatter object
 * itself (e.g. regex-replacing numbers inside an HTML price string) rather
 * than a single formatted value — prefer `useFormatMoney()` otherwise.
 */
export function moneyFormatter(currency: string): Intl.NumberFormat {
  return new Intl.NumberFormat(localeFor(currency), {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getCurrencySymbol(currency: string): string {
  try {
    const symbol = new Intl.NumberFormat(localeFor(currency), {
      style: "currency",
      currency,
    })
      .formatToParts(0)
      .find((p) => p.type === "currency")?.value;

    if (!symbol || symbol === currency) return currency;
    return symbol;
  } catch {
    return currency;
  }
}

function formatMoney(value: unknown, currency: string): string {
  if (value == null) return "—";

  const numberValue = Number(value);
  if (Number.isNaN(numberValue)) return "—";

  // ₦22,500, but ₦22,500.50: decimals show only when there are some.
  const whole = Math.round(numberValue * 100) % 100 === 0;

  return new Intl.NumberFormat(localeFor(currency), {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(numberValue);
}

function formatFromMinor(minor: unknown, currency: string): string {
  if (minor == null) return "—";

  const n = Number(minor);
  if (Number.isNaN(n)) return "—";

  return formatMoney(n / 100, currency);
}

function compactMajor(value: unknown, currency: string): string {
  if (value == null) return "—";

  const n = Number(value);
  if (Number.isNaN(n)) return "—";

  const abs = Math.abs(n);
  const symbol = getCurrencySymbol(currency);

  if (abs >= 1_000_000_000)
    return `${symbol}${(n / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${symbol}${(n / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${symbol}${(n / 1_000).toFixed(1)}K`;

  return formatMoney(n, currency);
}

function compactFromMinor(minor: unknown, currency: string): string {
  if (minor == null) return "—";

  const n = Number(minor);
  if (Number.isNaN(n)) return "—";

  return compactMajor(n / 100, currency);
}

// Whole units, no ".00": for deal values and totals, where kobo is noise
// and the zeros push the figure off a narrow card.
function wholeFromMinor(minor: unknown, currency: string): string {
  if (minor == null) return "—";

  const n = Number(minor);
  if (Number.isNaN(n)) return "—";

  return new Intl.NumberFormat(localeFor(currency), {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(n / 100));
}

/** "₦22,500.00" as "₦22,500", in price text the backend already formatted. */
export function dropZeroDecimals(price: string): string {
  return price.replace(/\.00(?!\d)/g, "");
}

/**
 * Single source of truth for currency display across the admin app.
 * Falls back to the active store's currency (via StoreScopeProvider) when a
 * call site doesn't have its own currency value (e.g. an order/invoice
 * that carries its own `currency` field) to pass in.
 */
export function useFormatMoney() {
  const { activeStoreCurrency } = useStoreScope();

  return {
    money: (value: unknown, currency?: string | null) =>
      formatMoney(value, currency || activeStoreCurrency),
    fromMinor: (minor: unknown, currency?: string | null) =>
      formatFromMinor(minor, currency || activeStoreCurrency),
    compact: (value: unknown, currency?: string | null) =>
      compactMajor(value, currency || activeStoreCurrency),
    compactFromMinor: (minor: unknown, currency?: string | null) =>
      compactFromMinor(minor, currency || activeStoreCurrency),
    wholeFromMinor: (minor: unknown, currency?: string | null) =>
      wholeFromMinor(minor, currency || activeStoreCurrency),
    symbol: (currency?: string | null) =>
      getCurrencySymbol(currency || activeStoreCurrency),
  };
}

import { cn } from "@/lib/utils";

/**
 * "₦3.11M" → symbol and amount, so the symbol can be set smaller and
 * quieter and the figure itself leads. Also handles code prefixes
 * ("NGN 3.11M") and falls back to the whole string.
 */
export function splitCurrency(formatted: string) {
  const match = formatted.match(/^([^\d\s.,-]+)\s?(.+)$/);
  return match
    ? { symbol: match[1], amount: match[2] }
    : { symbol: "", amount: formatted };
}

/** A formatted money string with its currency symbol set small and raised. */
export function MoneyFigure({
  value,
  onColor,
}: {
  value: string;
  /** On a brand-blue surface: a light tint instead of grey. */
  onColor?: boolean;
}) {
  const { symbol, amount } = splitCurrency(value);
  return (
    <>
      {symbol && (
        <span
          className={cn(
            "mr-0.5 align-[0.18em] text-[0.55em] font-medium",
            onColor ? "text-primary-foreground/70" : "text-muted-foreground",
          )}
        >
          {symbol}
        </span>
      )}
      {amount}
    </>
  );
}

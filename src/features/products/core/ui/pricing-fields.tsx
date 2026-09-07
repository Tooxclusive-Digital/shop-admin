"use client";

import { useMemo } from "react";
import type { UseFormReturn } from "react-hook-form";
import { TrendingDown, TrendingUp } from "lucide-react";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { useFormatMoney } from "@/shared/utils/format-money";
import { cn } from "@/lib/utils";

/** A price input with the store's currency symbol set into the field, so
 *  a merchant can see what they are typing without a label spelling it
 *  out. Numeric keypad on mobile via inputMode. */
function PriceInput({
  symbol,
  value,
  onChange,
  placeholder,
}: {
  symbol: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        {symbol}
      </span>
      <Input
        inputMode="decimal"
        className="pl-8"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function toNumber(v: unknown): number | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/**
 * Regular price, sale price and cost, plus the margin they imply.
 *
 * Shared by the add and edit forms so the two cannot drift — pricing is
 * the section a merchant is most likely to compare between them.
 */
export function PricingFields({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form: UseFormReturn<any>;
}) {
  const { symbol, money } = useFormatMoney();
  const currencySymbol = symbol();

  const regular = form.watch("regularPrice");
  const sale = form.watch("salePrice");
  const cost = form.watch("costPrice");

  // Margin is against what the customer actually pays, so a sale price
  // takes precedence over the regular one — a discounted item's real
  // margin is the thing worth knowing before discounting further.
  const margin = useMemo(() => {
    const c = toNumber(cost);
    const effective = toNumber(sale) ?? toNumber(regular);
    if (c === null || effective === null || effective <= 0) return null;

    const profit = effective - c;
    return {
      profit,
      percent: (profit / effective) * 100,
      onSale: toNumber(sale) !== null,
    };
  }, [regular, sale, cost]);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <FormField
          control={form.control}
          name="regularPrice"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Regular price</FormLabel>
              <FormControl>
                <PriceInput
                  symbol={currencySymbol}
                  placeholder="0"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="salePrice"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Sale price</FormLabel>
              <FormControl>
                <PriceInput
                  symbol={currencySymbol}
                  placeholder="Optional"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="costPrice"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Cost price
                <span className="ml-1.5 font-normal text-muted-foreground">
                  (private)
                </span>
              </FormLabel>
              <FormControl>
                <PriceInput
                  symbol={currencySymbol}
                  placeholder="Optional"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Only once there is something to say. An empty cost is the normal
          state for most of the catalogue, and a permanent "—" row would
          read as something missing rather than something optional. */}
      {margin ? (
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border px-3 py-2 text-sm",
            margin.profit < 0
              ? "border-destructive/30 bg-destructive/5"
              : "bg-muted/40",
          )}
        >
          {margin.profit < 0 ? (
            <TrendingDown className="size-4 shrink-0 text-destructive" />
          ) : (
            <TrendingUp className="size-4 shrink-0 text-muted-foreground" />
          )}

          <span className="font-medium">
            {margin.profit < 0 ? "Selling at a loss" : "Margin"}
          </span>

          <span
            className={cn(
              "font-semibold tabular-nums",
              margin.profit < 0 && "text-destructive",
            )}
          >
            {money(margin.profit)} ({margin.percent.toFixed(1)}%)
          </span>

          <span className="text-xs text-muted-foreground">
            {margin.onSale ? "on the sale price" : "per unit"}
          </span>
        </div>
      ) : null}
    </div>
  );
}

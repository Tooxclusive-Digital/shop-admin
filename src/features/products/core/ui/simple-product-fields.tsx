/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo } from "react";
import type { UseFormReturn } from "react-hook-form";
import { TrendingDown, TrendingUp } from "lucide-react";

import { SectionHeading } from "@/shared/ui/section-heading";
import { useFormatMoney } from "@/shared/utils/format-money";
import { cn } from "@/lib/utils";
import { InlineEditField } from "./inline-edit-field";

/** Same parse the variants table uses: blank is unset, not zero. */
function toNumber(v: unknown): number | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/**
 * A simple product's own price, stock and dimensions.
 *
 * Shared by Add Product and Edit Product so the two cannot drift — this
 * section was duplicated line for line between them, which is how the
 * cost price field ended up on one before the other.
 *
 * Tap to edit, matching the variants table. A variable product's numbers
 * are edited that way one tab over, and a merchant switching between the
 * two should not meet two different ideas of how to change a price.
 */
export function SimpleProductFields({ form }: { form: UseFormReturn<any> }) {
  const { symbol, money } = useFormatMoney();
  const currencySymbol = symbol();

  const errors = form.formState.errors as Record<string, { message?: string }>;
  const set = (name: string) => (next: string) =>
    form.setValue(name, next, { shouldDirty: true, shouldValidate: true });

  const regular = form.watch("regularPrice");
  const sale = form.watch("salePrice");
  const cost = form.watch("costPrice");

  // Margin against what the customer actually pays, so a sale price wins
  // over the regular one — a discounted item's real margin is the thing
  // worth knowing before discounting further. Mirrors PricingFields.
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

  const field = (name: string) => ({
    value: form.watch(name),
    onChange: set(name),
    error: errors?.[name]?.message,
  });

  return (
    <div className="space-y-5 rounded-lg border p-4">
      <SectionHeading>Simple product details</SectionHeading>

      {/* Read-only, like the variants table: both are generated on save
          and a merchant editing one by hand breaks the link to the label
          already printed and stuck on the box. Mono so the characters are
          distinguishable, truncated because generated codes run long. */}
      <div className="grid grid-cols-2 gap-4 sm:max-w-lg">
        <ReadOnly label="SKU" value={form.watch("sku")} />
        <ReadOnly label="Barcode" value={form.watch("barcode")} />
      </div>

      {/* Money and stock on one line: five short numbers a merchant reads
          across rather than hunts down a column for. */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-5">
        <InlineEditField
          label="Regular price"
          {...field("regularPrice")}
          prefix={currencySymbol}
          inputMode="decimal"
        />
        <InlineEditField
          label="Sale price"
          {...field("salePrice")}
          prefix={currencySymbol}
          inputMode="decimal"
        />
        <InlineEditField
          label="Cost price"
          {...field("costPrice")}
          prefix={currencySymbol}
          inputMode="decimal"
        />
        <InlineEditField
          label="Stock"
          {...field("stockQuantity")}
          inputMode="numeric"
        />
        <InlineEditField
          label="L.S.T"
          hint="Low Stock Threshold — the level at which this product starts showing as Low, so you know to reorder before it runs out."
          {...field("lowStockThreshold")}
          inputMode="numeric"
        />
      </div>

      {/* What the cost price is for, shown the moment both numbers exist
          rather than waiting for a report. */}
      {margin ? (
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md px-3 py-2 text-sm",
            margin.profit >= 0
              ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
              : "bg-destructive/10 text-destructive",
          )}
        >
          {margin.profit >= 0 ? (
            <TrendingUp className="size-4 shrink-0" />
          ) : (
            <TrendingDown className="size-4 shrink-0" />
          )}
          <span className="font-medium">{money(margin.profit)}</span>
          <span>profit per item</span>
          <span className="text-xs opacity-80">
            ({margin.percent.toFixed(1)}% margin
            {margin.onSale ? " at the sale price" : ""})
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
        <InlineEditField
          label="Weight"
          {...field("weight")}
          inputMode="decimal"
        />
        <InlineEditField
          label="Length"
          {...field("length")}
          inputMode="decimal"
        />
        <InlineEditField
          label="Width"
          {...field("width")}
          inputMode="decimal"
        />
        <InlineEditField
          label="Height"
          {...field("height")}
          inputMode="decimal"
        />
      </div>
    </div>
  );
}

/** A generated identifier: shown, never typed over. */
function ReadOnly({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  const text = (value ?? "").trim();
  return (
    <div className="space-y-1">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <p
        title={text || undefined}
        className="truncate px-2.5 py-1.5 font-mono text-xs text-muted-foreground"
      >
        {text || "Generated on save"}
      </p>
    </div>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo } from "react";
import type { UseFormReturn } from "react-hook-form";
import {
  Boxes,
  Coins,
  Tag,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";

import { useFormatMoney } from "@/shared/utils/format-money";
import { cn } from "@/lib/utils";
import { InlineEditField } from "./inline-edit-field";
import { DimensionUnitSelect } from "./dimension-unit-select";
import { asDimensionUnit } from "../config/dimension-units";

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

  // Which figure the customer actually pays, so the header shows that
  // one and strikes through the other.
  const onSale = toNumber(sale) !== null && toNumber(sale)! > 0;

  const field = (name: string) => ({
    value: form.watch(name),
    onChange: set(name),
    error: errors?.[name]?.message,
  });

  // Weight is always kg; the sizes are in the unit picked beside them,
  // which quotes print after them.
  const unit = asDimensionUnit(form.watch("dimensionUnit"));
  const inUnit = (v: string) => `${v} ${unit}`;

  const stock = toNumber(form.watch("stockQuantity"));
  const lst = toNumber(form.watch("lowStockThreshold"));
  const isLow = stock !== null && lst !== null && lst > 0 && stock <= lst;

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      {/* A banded card, the way billing lays out a plan: the figure that
          matters in a tinted header, the rest in labelled bands beneath.
          A flat grid of ten inputs gave a price the same weight as a
          width, which is not how a merchant reads this. */}
      <div className="bg-linear-to-br from-primary/8 via-primary/4 to-background px-5 py-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="px-2.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Selling for
            </span>
            <div className="flex items-end gap-2.5">
              {/* Formatted while read, raw while typed: a merchant types
                  100000 and should get ₦100,000.00 back, matching the
                  struck-through figure beside it rather than sitting next
                  to it in a different notation. */}
              <InlineEditField
                label=""
                {...field(onSale ? "salePrice" : "regularPrice")}
                prefix={currencySymbol}
                format={(v) => money(v)}
                inputMode="decimal"
                size="hero"
              />
              {onSale ? (
                <span className="pb-2 text-sm text-muted-foreground line-through">
                  {money(toNumber(regular))}
                </span>
              ) : null}
            </div>
          </div>

          {margin ? (
            <div
              className={cn(
                "flex items-center gap-2 rounded-full px-3 py-1.5 text-sm",
                margin.profit >= 0
                  ? "bg-emerald-100/70 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
                  : "bg-destructive/10 text-destructive",
              )}
            >
              {margin.profit >= 0 ? (
                <TrendingUp className="size-4 shrink-0" />
              ) : (
                <TrendingDown className="size-4 shrink-0" />
              )}
              <span className="font-semibold">{money(margin.profit)}</span>
              <span className="text-xs opacity-80">
                profit &middot; {margin.percent.toFixed(1)}% margin
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* One band: what it costs and what is left of it are read
          together, so a merchant is not comparing a price in one row
          against a stock count in another. */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t px-5 py-4 sm:grid-cols-3 2xl:grid-cols-5">
        <InlineEditField
          label="Regular price"
          icon={<Tag className="size-3.5" />}
          {...field("regularPrice")}
          prefix={currencySymbol}
          format={(v) => money(v)}
          inputMode="decimal"
        />
        <InlineEditField
          label="Sale price"
          icon={<Tag className="size-3.5" />}
          {...field("salePrice")}
          prefix={currencySymbol}
          format={(v) => money(v)}
          inputMode="decimal"
          placeholder="No sale"
        />
        <InlineEditField
          label="Cost price"
          icon={<Coins className="size-3.5" />}
          hint="What you pay for this product. Never shown to customers — it is what makes margin and profit reportable."
          {...field("costPrice")}
          prefix={currencySymbol}
          format={(v) => money(v)}
          inputMode="decimal"
        />
        <InlineEditField
          label="In stock"
          icon={<Boxes className="size-3.5" />}
          {...field("stockQuantity")}
          inputMode="numeric"
        />
        <InlineEditField
          label="Low stock at"
          icon={<TriangleAlert className="size-3.5" />}
          hint="The stock level at which this product starts showing as low, so you know to reorder before it runs out."
          {...field("lowStockThreshold")}
          inputMode="numeric"
        />
      </div>

      {/* Said here rather than left for the merchant to compare two
          numbers themselves. */}
      {isLow ? (
        <div className="border-t px-5 py-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
            <TriangleAlert className="size-3.5" />
            Running low — time to reorder
          </span>
        </div>
      ) : null}

      {/* Shipping */}
      <div className="grid grid-cols-2 gap-4 border-t px-5 py-4 sm:grid-cols-5">
        <InlineEditField
          label="Weight"
          {...field("weight")}
          format={(v) => `${v} kg`}
          placeholder="0 kg"
          inputMode="decimal"
        />
        <InlineEditField
          label="Length"
          {...field("length")}
          format={inUnit}
          placeholder={`0 ${unit}`}
          inputMode="decimal"
        />
        <InlineEditField
          label="Width"
          {...field("width")}
          format={inUnit}
          placeholder={`0 ${unit}`}
          inputMode="decimal"
        />
        <InlineEditField
          label="Height"
          {...field("height")}
          format={inUnit}
          placeholder={`0 ${unit}`}
          inputMode="decimal"
        />
        <div className="space-y-1">
          <span className="text-xs font-medium text-muted-foreground">
            Size unit
          </span>
          <DimensionUnitSelect
            value={unit}
            onChange={(next) =>
              form.setValue("dimensionUnit", next, { shouldDirty: true })
            }
          />
        </div>
      </div>

      {/* Generated identifiers, last: read far more often than they are
          thought about, and never edited. */}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-t bg-muted/30 px-5 py-3">
        <Identifier label="SKU" value={form.watch("sku")} />
        <Identifier label="Barcode" value={form.watch("barcode")} />
      </div>
    </div>
  );
}

/** A generated code: shown, never typed over. */
function Identifier({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  const text = (value ?? "").trim();
  return (
    <div className="flex min-w-0 items-baseline gap-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span
        title={text || undefined}
        className="truncate font-mono text-xs text-foreground/70"
      >
        {text || "Generated on save"}
      </span>
    </div>
  );
}

"use client";

import { Badge } from "@/shared/ui/badge";
import type { ShippingOption } from "../hooks/use-shipping-options";

type Money = (value: unknown, currency?: string | null) => string;

export function shippingFeeLabel(opt: ShippingOption, money: Money): string {
  if (opt.pricingMode !== "weight") return money(opt.price);

  const amounts = (opt.weightTiers ?? []).map((t) => Number(t.amount));
  if (amounts.length === 0) return "By weight";
  const min = Math.min(...amounts);
  const max = Math.max(...amounts);
  // The range says it varies; the fee column needs no "by weight" too.
  return min === max ? money(min) : `${money(min)} – ${money(max)}`;
}

/** Fee plus a "Free from ₦X" badge when the option has a threshold. */
export function ShippingFeeSummary({
  opt,
  money,
  align = "start",
}: {
  opt: ShippingOption;
  money: Money;
  align?: "start" | "end";
}) {
  const threshold =
    opt.freeShippingThreshold != null ? Number(opt.freeShippingThreshold) : 0;

  return (
    <span
      className={
        align === "end"
          ? "flex flex-wrap items-center justify-end gap-1.5"
          : "flex flex-wrap items-center gap-1.5"
      }
    >
      <span>{shippingFeeLabel(opt, money)}</span>
      {threshold > 0 && (
        <Badge variant="outline" className="h-5 px-2 text-[11px] font-normal">
          Free from {money(threshold)}
        </Badge>
      )}
    </span>
  );
}

// src/features/analytics/commerce/ui/top-products-mobile-row.tsx
"use client";

import { AppImage } from "@/shared/ui/app-image";
import * as React from "react";
import Link from "next/link";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { CommerceTopProductRow } from "../../overview/types/commerce-analytics.type";

export function TopProductsMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<CommerceTopProductRow>) {
  const r = row.original;
  const { money } = useFormatMoney();

  const priceText = (row_: CommerceTopProductRow) => {
    if (!row_.price) return "—";
    return money(row_.price, row_.currency);
  };

  const amountText = (row_: CommerceTopProductRow) =>
    money(row_.revenueMinor ?? 0, row_.currency);

  const name = r.productName || "—";
  const variant = r.variantTitle ? ` — ${r.variantTitle}` : "";
  const href = r.productId ? `/products/${r.productId}` : undefined;

  const cats = r.categories ?? [];
  const first = cats.slice(0, 2);
  const rest = cats.length - first.length;

  return (
    <div
      className={[
        "px-4 py-4",
        onRowClick ? "cursor-pointer active:bg-muted/40" : "",
      ].join(" ")}
      onClick={() => onRowClick?.(r)}
    >
      {/* Top: product + amount */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {/* thumb */}
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border bg-muted/30">
            {r.imageUrl ? (
              <AppImage
                width={48}
                height={48}
                src={r.imageUrl}
                alt={name}
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>

          {/* title */}
          <div className="min-w-0">
            {href ? (
              <Link
                href={href}
                className="block text-sm font-semibold text-primary truncate hover:underline"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                {name}
                <span className="text-muted-foreground font-normal">
                  {variant}
                </span>
              </Link>
            ) : (
              <div className="text-sm font-semibold truncate">
                {name}
                <span className="text-muted-foreground font-normal">
                  {variant}
                </span>
              </div>
            )}

            {/* categories */}
            {cats.length ? (
              <div className="mt-2 flex flex-wrap gap-1">
                {first.map((c) => (
                  <Badge
                    key={c}
                    variant="secondary"
                    className="h-5 px-2 text-[11px] font-normal"
                  >
                    {c}
                  </Badge>
                ))}
                {rest > 0 ? (
                  <Badge
                    variant="outline"
                    className="h-5 px-2 text-[11px] font-normal"
                  >
                    +{rest}
                  </Badge>
                ) : null}
              </div>
            ) : (
              <div className="mt-2 text-xs text-muted-foreground">—</div>
            )}
          </div>
        </div>

        {/* amount */}
        <div className="shrink-0 text-right">
          <div className="text-xs text-muted-foreground">Amount</div>
          <div className="text-sm font-semibold tabular-nums">
            {amountText(r)}
          </div>
        </div>
      </div>

      {/* Bottom: price + qty */}
      <div className="mt-3 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Price</span>
          <span className="font-medium tabular-nums">{priceText(r)}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Qty</span>
          <span className="font-medium tabular-nums">{r.quantity ?? 0}</span>
        </div>
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import Image from "next/image";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { ProductListRow } from "../types/product.type";
import { Badge } from "@/shared/ui/badge";
import { RowActions } from "@/shared/ui/row-actions";
import { useRouter } from "next/navigation";

// price_html is already a fully-formatted currency string/range from the
// backend (e.g. "₦8,500.00 – ₦35,000.00", or with <del>/<ins> sale markup)
// — render it directly instead of re-parsing it as raw numbers, which
// produced ₦NaN once the backend started returning currency-formatted
// text here.
function renderPrice(priceHtml: string | null | undefined) {
  if (!priceHtml) return <span className="text-muted-foreground">—</span>;

  if (priceHtml.includes("<")) {
    return (
      <span
        className="tabular-nums [&_del]:text-muted-foreground [&_del]:mr-2 [&_del]:line-through [&_ins]:font-semibold [&_ins]:text-green-600"
        dangerouslySetInnerHTML={{ __html: priceHtml }}
      />
    );
  }

  return <span className="tabular-nums">{priceHtml}</span>;
}

export function ProductsMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<ProductListRow>) {
  const router = useRouter();
  const p = row.original;

  const editHref = `/products/${p.id}?tab=products`;
  const deleteEndpoint = `/api/catalog/products/${p.id}`;

  return (
    <div
      className="px-4 py-5 cursor-pointer active:bg-muted/40"
      onClick={() => {
        onRowClick?.(p);
        router.push(editHref);
      }}
    >
      <div className="flex items-start gap-3">
        {/* Image */}
        <div className="relative h-18 w-18 shrink-0 overflow-hidden rounded-md border bg-muted">
          {p.imageUrl ? (
            <Image
              src={p.imageUrl}
              alt={p.name}
              fill
              className="object-cover"
            />
          ) : null}
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-primary truncate">{p.name}</p>

          <div className="mt-1 flex flex-wrap items-center gap-2">
            {p.status === "active" ? (
              <Badge variant="success">Active</Badge>
            ) : p.status === "draft" ? (
              <Badge variant="muted">Draft</Badge>
            ) : p.status === "archived" ? (
              <Badge variant="muted">Archived</Badge>
            ) : (
              <Badge variant="muted">{p.status}</Badge>
            )}

            <span className="text-xs text-muted-foreground">
              Stock:{" "}
              <span className="font-medium text-foreground">
                {p.stock ?? 0}
              </span>
            </span>

            <span className="text-xs text-muted-foreground">
              Variants:{" "}
              <span className="font-medium text-foreground">
                {p.variantCount ?? 0}
              </span>
            </span>
          </div>

          <div className="mt-2 text-xs">{renderPrice(p.price_html)}</div>
        </div>

        {/* Actions — prevent row navigation */}
        <div
          className="shrink-0"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <RowActions
            row={p}
            editHref={editHref}
            deleteEndpoint={deleteEndpoint}
            refetchKey="products"
          />
        </div>
      </div>
    </div>
  );
}

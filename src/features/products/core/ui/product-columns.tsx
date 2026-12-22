"use client";

import { ROW_LINK } from "@/shared/config/link-styles";
import Image from "next/image";
import { type ColumnDef, type Row } from "@tanstack/react-table";
import { SortableHeader } from "@/shared/ui/sortable-header";
import { Badge } from "@/shared/ui/badge";
import type { ProductListRow } from "../types/product.type";
import Link from "next/link";
import { ProductRowActions } from "./product-row-actions";
import { dropZeroDecimals } from "@/shared/utils/format-money";
import { getProductStatusVariant } from "@/shared/lib/status-variants";

export function productColumns({
  canDelete,
  canUpdate,
}: {
  canDelete: boolean;
  canUpdate: boolean;
  /** No longer used for price formatting — price_html arrives from the
   * backend already formatted in the store's currency. Kept in the
   * signature for compatibility with existing callers. */
  currency?: string;
}): ColumnDef<ProductListRow>[] {
  return [
    {
      accessorKey: "imageUrl",
      header: () => <span className="sr-only">Photo</span>,
      cell: ({ row }) => {
        const url = row.original.imageUrl;
        return (
          <div className="relative h-10 w-10 overflow-hidden rounded-md border bg-muted">
            {url ? (
              <Image
                src={url}
                alt={row.original.name}
                fill
                className="object-cover"
              />
            ) : null}
          </div>
        );
      },
      enableSorting: false,
    },
    {
      accessorKey: "name",
      header: ({ column }) => (
        <SortableHeader column={column} title="Product" />
      ),
      cell: ({ row }) => {
        const { name, status, productType } = row.original;
        const href =
          productType === "bundle"
            ? `/products/bundles/${row.original.id}`
            : `/products/${row.original.id}?tab=products`;
        return (
          <div className="font-medium">
            {canUpdate ? (
              <Link href={href} className={ROW_LINK}>
                {name}
                <span className="font-bold">
                  {status === "draft" && " - Draft"}
                </span>
              </Link>
            ) : (
              <>
                {name}
                <span className="font-bold">
                  {status === "draft" && " - Draft"}
                </span>
              </>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "productType",
      header: () => <div>Type</div>,
      cell: ({ row }) => {
        const type = row.original.productType;
        return (
          <span>
            {type === "bundle"
              ? "Bundle"
              : type === "variable"
                ? "Variable"
                : "Simple"}
          </span>
        );
      },
      enableSorting: false,
    },
    {
      accessorKey: "price_html",
      header: ({ column }) => (
        <div className="flex justify-end">
          <SortableHeader column={column} title="Price" />
        </div>
      ),
      cell: ({ row }) => {
        const priceHtml = row.original.price_html;

        if (!priceHtml) {
          if (row.original.productType === "bundle") {
            return (
              <div
                className="text-right text-muted-foreground"
                title="A bundle's price is calculated from whatever variants the customer picks for each component, minus its discount — not a fixed price, so there's nothing to show here."
              >
                Priced per component
              </div>
            );
          }
          return <div className="text-right text-muted-foreground">—</div>;
        }

        // price_html is already a fully-formatted currency string/range
        // from the backend (e.g. "₦8,500.00 – ₦35,000.00", or with
        // <del>/<ins> sale markup) — render it directly instead of
        // re-parsing it as raw numbers, which produced ₦NaN once the
        // backend started returning currency-formatted text here.
        if (priceHtml.includes("<")) {
          return (
            <div
              className="text-right font-medium [&_del]:font-normal [&_del]:text-muted-foreground [&_del]:mr-2 [&_del]:line-through [&_ins]:font-semibold [&_ins]:text-green-600"
              dangerouslySetInnerHTML={{ __html: dropZeroDecimals(priceHtml) }}
            />
          );
        }

        return (
          <div className="text-right font-medium">
            {dropZeroDecimals(priceHtml)}
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: () => <div>Status</div>,
      cell: ({ row }) => {
        const status = row.original.status;
        return (
          <div className="flex flex-wrap gap-1">
            <Badge variant={getProductStatusVariant(status)}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </Badge>
          </div>
        );
      },
      enableSorting: false,
    },
    {
      accessorKey: "stock",
      header: ({ column }) => (
        <div className="flex justify-end">
          <SortableHeader column={column} title="In stock" />
        </div>
      ),
      cell: ({ row }) => (
        <div className="text-right">{row.original.stock ?? 0}</div>
      ),
    },
    {
      accessorKey: "variantCount",
      header: ({ column }) => (
        <div className="flex justify-end">
          <SortableHeader column={column} title="Variants" />
        </div>
      ),
      cell: ({ row }) => (
        <div className="text-right">{row.original.variantCount}</div>
      ),
    },
    // Printing labels needs no delete permission, so the column shows
    // for anyone who can do *something* — not just deleters, as before.
    {
      accessorKey: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }: { row: Row<ProductListRow> }) => (
        <ProductRowActions
          productId={row.original.id}
          productName={row.original.name}
          canUpdate={canUpdate}
          canDelete={canDelete}
        />
      ),
      enableSorting: false,
    } satisfies ColumnDef<ProductListRow>,
  ];
}

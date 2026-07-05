"use client";

import Image from "next/image";
import { type ColumnDef, type Row } from "@tanstack/react-table";
import { SortableHeader } from "@/shared/ui/sortable-header";
import { Badge } from "@/shared/ui/badge";
import type { ProductListRow } from "../types/product.type";
import Link from "next/link";
import { DeleteIconDialog } from "@/shared/ui/delete-dialog-icon";

const ngn = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatPriceHtml(priceHtml: string) {
  return priceHtml.replace(/\d+/g, (match) => ngn.format(Number(match)));
}

export function productColumns({
  canDelete,
  canUpdate,
}: {
  canDelete: boolean;
  canUpdate: boolean;
}): ColumnDef<ProductListRow>[] {
  return [
    {
      accessorKey: "imageUrl",
      header: () => <div className="w-10 text-center">#</div>,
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
              <Link href={href} className="text-primary font-bold">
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
          <Badge variant={type === "bundle" ? "info" : "muted"}>
            {type === "bundle"
              ? "Bundle"
              : type === "variable"
                ? "Variable"
                : "Simple"}
          </Badge>
        );
      },
      enableSorting: false,
    },
    {
      accessorKey: "price_html",
      header: ({ column }) => <SortableHeader column={column} title="Price" />,
      cell: ({ row }) => {
        const priceHtml = row.original.price_html;

        if (!priceHtml) {
          if (row.original.productType === "bundle") {
            return (
              <div
                className="text-xs text-muted-foreground"
                title="A bundle's price is calculated from whatever variants the customer picks for each component, minus its discount — not a fixed price, so there's nothing to show here."
              >
                Priced per component
              </div>
            );
          }
          return <div className="text-muted-foreground">—</div>;
        }

        // case 1: contains <del>/<ins> (on sale)
        if (priceHtml.includes("<")) {
          const formatted = formatPriceHtml(priceHtml);
          return (
            <div
              className="tabular-nums [&_del]:text-muted-foreground [&_del]:mr-2 [&_del]:line-through [&_ins]:font-semibold [&_ins]:text-green-600"
              dangerouslySetInnerHTML={{ __html: formatted }}
            />
          );
        }

        // case 2: normal range or single price ("42000 - 65000")
        const parts = priceHtml.split("-").map((p) => p.trim());
        const formatted =
          parts.length === 2
            ? `${ngn.format(+parts[0])} - ${ngn.format(+parts[1])}`
            : ngn.format(+parts[0]);

        return <div className="tabular-nums">{formatted}</div>;
      },
    },
    {
      accessorKey: "status",
      header: () => <div>Status</div>,
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {row.original.status === "active" ? (
            <Badge variant="success">Active</Badge>
          ) : row.original.status === "draft" ? (
            <Badge variant="muted">Draft</Badge>
          ) : row.original.status === "archived" ? (
            <Badge variant="muted">Archived</Badge>
          ) : (
            <Badge variant="muted">{row.original.status}</Badge>
          )}
        </div>
      ),
      enableSorting: false,
    },
    {
      accessorKey: "stock",
      header: ({ column }) => (
        <SortableHeader column={column} title="In Stock" />
      ),
      cell: ({ row }) => (
        <div className="tabular-nums text-center">
          {row.original.stock ?? 0}
        </div>
      ),
    },
    {
      accessorKey: "variantCount",
      header: ({ column }) => (
        <SortableHeader column={column} title="Variants" />
      ),
      cell: ({ row }) => (
        <div className="tabular-nums text-center">
          {row.original.variantCount}
        </div>
      ),
    },
    // Only include actions column if user has delete permission
    ...(canDelete
      ? [
          {
            accessorKey: "actions",
            header: () => <div className="text-center">Action</div>,
            cell: ({ row }: { row: Row<ProductListRow> }) => (
              <DeleteIconDialog
                endpoint={`/api/catalog/products/${row.original.id}`}
                refetchKey="products"
                useIconButton
              />
            ),
            enableSorting: false,
          } satisfies ColumnDef<ProductListRow>,
        ]
      : []),
  ];
}

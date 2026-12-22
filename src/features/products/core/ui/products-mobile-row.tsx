"use client";

import Image from "next/image";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { ProductListRow } from "../types/product.type";
import { Badge } from "@/shared/ui/badge";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { RowActions } from "@/shared/ui/row-actions";
import { dropZeroDecimals } from "@/shared/utils/format-money";
import { useRouter } from "next/navigation";

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  draft: "Draft",
  archived: "Archived",
};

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
        dangerouslySetInnerHTML={{ __html: dropZeroDecimals(priceHtml) }}
      />
    );
  }

  return <span className="tabular-nums">{dropZeroDecimals(priceHtml)}</span>;
}

export function ProductsMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<ProductListRow>) {
  const router = useRouter();
  const p = row.original;

  const editHref = `/products/${p.id}?tab=products`;
  const deleteEndpoint = `/api/catalog/products/${p.id}`;

  const variants = p.variantCount ?? 0;

  return (
    <MobileListRow
      onClick={() => {
        onRowClick?.(p);
        router.push(editHref);
      }}
      media={
        <div className="relative size-12 overflow-hidden rounded-md border bg-muted">
          {p.imageUrl ? (
            <Image
              src={p.imageUrl}
              alt={p.name}
              fill
              sizes="48px"
              className="object-cover"
            />
          ) : null}
        </div>
      }
      title={p.name}
      lines={[
        p.price_html && (
          <span key="price" className="text-foreground">
            {renderPrice(p.price_html)}
          </span>
        ),
        <span key="stock" className="flex items-center gap-2">
          <Badge variant={p.status === "active" ? "success" : "muted"}>
            {STATUS_LABEL[p.status] ?? p.status}
          </Badge>
          <span className="truncate">
            {facts(
              `${p.stock ?? 0} in stock`,
              variants > 1 && `${variants} variants`,
            )}
          </span>
        </span>,
      ]}
      actions={
        <RowActions
          row={p}
          editHref={editHref}
          deleteEndpoint={deleteEndpoint}
          refetchKey="products"
        />
      }
    />
  );
}

// src/features/analytics/commerce/ui/top-products-mobile-row.tsx
"use client";

import { AppImage } from "@/shared/ui/app-image";
import Link from "next/link";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { CommerceTopProductRow } from "../../overview/types/commerce-analytics.type";

export function TopProductsMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<CommerceTopProductRow>) {
  const r = row.original;
  const { money } = useFormatMoney();

  const name = r.productName || "—";
  const href = r.productId ? `/products/${r.productId}` : undefined;
  const label = (
    <>
      {name}
      {r.variantTitle ? (
        <span className="font-normal text-muted-foreground">
          {" "}
          · {r.variantTitle}
        </span>
      ) : null}
    </>
  );

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(r))}
      media={
        <div className="size-12 overflow-hidden rounded-md border bg-muted">
          {r.imageUrl ? (
            <AppImage
              width={48}
              height={48}
              src={r.imageUrl}
              alt={name}
              className="size-full object-cover"
            />
          ) : null}
        </div>
      }
      title={
        href ? (
          <Link
            href={href}
            className="hover:underline"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            {label}
          </Link>
        ) : (
          label
        )
      }
      lines={[
        facts(
          `${r.quantity ?? 0} sold`,
          r.price && `${money(r.price, r.currency)} each`,
        ),
        (r.categories ?? []).join(", "),
      ]}
      amount={money(r.revenueMinor ?? 0, r.currency)}
    />
  );
}

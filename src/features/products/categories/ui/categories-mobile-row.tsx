/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import Image from "next/image";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { Category } from "../types/category.type";
import { Badge } from "@/shared/ui/badge";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { RowActions } from "@/shared/ui/row-actions";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";

export function CategoriesMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<Category>) {
  const c = row.original;
  const products = c.productCount ?? 0;
  const parent = (c as any).parentName as string | undefined;

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(c))}
      media={
        <div className="relative size-12 overflow-hidden rounded-md border bg-muted">
          {c.imageUrl ? (
            <Image
              src={c.imageUrl}
              alt={c.name}
              fill
              sizes="48px"
              className="object-cover"
            />
          ) : null}
        </div>
      }
      title={c.name}
      lines={[
        <span key="products" className="flex items-center gap-2">
          <Badge variant={getActiveInactiveVariant(c.isActive)}>
            {c.isActive ? "Active" : "Inactive"}
          </Badge>
          <span className="truncate">
            {facts(
              `${products} product${products === 1 ? "" : "s"}`,
              parent && `In ${parent}`,
            )}
          </span>
        </span>,
      ]}
      actions={
        <RowActions
          row={c}
          deleteEndpoint={`/api/catalog/categories/${c.id}`}
          refetchKey="categories"
        />
      }
    />
  );
}

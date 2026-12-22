"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import type { InventoryOverviewRow } from "../types/inventory.type";
import type { InventoryGroupRow } from "./inventory-columns";
import { InventoryAdjustAction } from "./inventory-adjust-action";

type RowType = InventoryGroupRow | InventoryOverviewRow;

function isGroupRow(r: RowType): r is InventoryGroupRow {
  return (r as InventoryGroupRow).children !== undefined;
}

export function InventoryMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<RowType>) {
  const r = row.original;

  const meta = (table.options.meta ?? {}) as {
    locationId: string;
    canAdjust?: boolean;
    storeId?: string;
    expanded: Record<string, boolean>;
    toggleExpanded: (productId: string) => void;
  };

  // "In stock" is the figure to act on; the other two explain it.
  const held = facts(
    r.committed > 0 && `${r.committed} committed`,
    `${r.onHand} on hand`,
  );
  const inStock = (
    <>
      {r.inStock}{" "}
      <span className="text-[13px] font-normal text-muted-foreground">
        in stock
      </span>
    </>
  );
  const flag = r.lowStock ? (
    <Badge variant="warning">Low stock</Badge>
  ) : r.notStocked ? (
    <Badge variant="muted">Not stocked</Badge>
  ) : null;

  // Variant row
  if (!isGroupRow(r)) {
    return (
      <MobileListRow
        className="bg-muted/20 pl-11"
        onClick={onRowClick && (() => onRowClick(r))}
        title={r.variantTitle ?? "Default"}
        lines={[r.sku, held]}
        amount={inStock}
        status={
          <>
            {flag}
            {meta.canAdjust !== false && (
              <InventoryAdjustAction row={r} locationId={meta.locationId} />
            )}
          </>
        }
      />
    );
  }

  // Group row
  const open = !!meta.expanded[r.productId];
  const Chevron = open ? ChevronDown : ChevronRight;
  const variants = r.children.length;

  return (
    <MobileListRow
      onClick={() => meta.toggleExpanded(r.productId)}
      media={<Chevron className="mt-1 size-4 text-muted-foreground" />}
      title={r.productName}
      lines={[`${variants} variant${variants === 1 ? "" : "s"}`, held]}
      amount={inStock}
      status={flag}
    />
  );
}

// features/inventory/ledger/ui/ledger-mobile-row.tsx
"use client";

import { cn } from "@/lib/utils";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { formatOrderDate } from "@/features/orders/lib/order-date";
import type { InventoryLedgerRow } from "../types/ledger.type";
import {
  getMovementTypeLabel,
  getMovementTypeVariant,
} from "@/shared/lib/status-variants";

function TypeBadge({ type }: { type: string }) {
  return (
    <Badge variant={getMovementTypeVariant(type)}>
      {getMovementTypeLabel(type)}
    </Badge>
  );
}

/** "+5 available", in its direction's colour. Nothing when it didn't move. */
function Delta({ n, of }: { n: number; of: string }) {
  if (!n) return null;
  return (
    <div className="text-[13px] font-normal text-muted-foreground">
      <span
        className={cn(
          "text-[15px] font-semibold",
          n < 0 ? "text-red-600" : "text-green-600",
        )}
      >
        {n > 0 ? `+${n}` : n}
      </span>{" "}
      {of}
    </div>
  );
}

export function LedgerMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<InventoryLedgerRow>) {
  const r = row.original;
  const available = Number(r.deltaAvailable ?? 0);
  const reserved = Number(r.deltaReserved ?? 0);

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(r))}
      title={r.variantName ?? "Unknown variant"}
      lines={[
        r.locationName ?? "Unknown location",
        r.createdAt && formatOrderDate(r.createdAt),
        r.note,
      ]}
      amount={
        available || reserved ? (
          <div className="text-right">
            <Delta n={available} of="available" />
            <Delta n={reserved} of="reserved" />
          </div>
        ) : null
      }
      status={<TypeBadge type={r.type} />}
    />
  );
}

// features/pickup/components/pickup-location-mobile-row.tsx
"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { RowActions } from "@/shared/ui/row-actions";
import type { PickupLocation } from "../types/pickup-location.type";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";

export function PickupLocationMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<PickupLocation>) {
  const p = row.original;

  const meta = (table.options.meta ?? {}) as {
    onEdit?: (row: PickupLocation) => void;
    canEdit?: boolean;
  };

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(p))}
      title={p.name}
      lines={[p.state, p.inventoryName && `Stock from ${p.inventoryName}`]}
      status={
        <Badge variant={getActiveInactiveVariant(p.isActive)}>
          {p.isActive ? "Active" : "Inactive"}
        </Badge>
      }
      actions={
        <RowActions
          row={p}
          onEdit={() => meta.onEdit?.(p)}
          deleteEndpoint={`/api/pickup/admin/${p.id}`}
          refetchKey="pickup locations"
          canEdit={meta.canEdit}
          canDelete={meta.canEdit}
        />
      }
    />
  );
}

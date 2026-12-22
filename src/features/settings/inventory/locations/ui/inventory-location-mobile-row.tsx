"use client";

import { Badge } from "@/shared/ui/badge";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { RowActions } from "@/shared/ui/row-actions";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";
import type { InventoryLocation } from "../types/inventory-location.type";

/** A location on a phone: its name, kind and code; whether it's in use. */
export function InventoryLocationMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<InventoryLocation>) {
  const loc = row.original;
  const meta = (table.options.meta ?? {}) as {
    onEdit?: (loc: InventoryLocation) => void;
    canEdit?: boolean;
    canDelete?: boolean;
  };
  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(loc))}
      title={loc.name}
      lines={[
        <span key="type" className="capitalize">
          {loc.type}
          {loc.code ? <span className="normal-case"> · {loc.code}</span> : null}
        </span>,
        loc.fulfillsOnlineOrders && "Online orders sent from here",
      ]}
      status={
        <Badge variant={getActiveInactiveVariant(!!loc.isActive)}>
          {loc.isActive ? "Active" : "Inactive"}
        </Badge>
      }
      actions={
        <RowActions
          row={loc}
          onEdit={meta.onEdit}
          deleteEndpoint={`/api/inventory/locations/${loc.id}`}
          refetchKey="inventory-locations"
          canEdit={meta.canEdit}
          canDelete={meta.canDelete}
        />
      }
    />
  );
}

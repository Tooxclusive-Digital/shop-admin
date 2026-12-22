"use client";

import { Badge } from "@/shared/ui/badge";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";
import type { BookingResource } from "../types/resource.type";
import { ResourceActions, ResourceAvatar } from "./resource-columns";

/** Someone customers can book, on a phone: who they are and if they're on. */
export function ResourceMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<BookingResource>) {
  const r = row.original;
  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(r))}
      media={<ResourceAvatar r={r} />}
      title={r.name}
      lines={[r.role, r.timezone]}
      status={
        <Badge variant={getActiveInactiveVariant(r.isActive)}>
          {r.isActive ? "Active" : "Inactive"}
        </Badge>
      }
      actions={<ResourceActions r={r} />}
    />
  );
}

"use client";

import { Badge } from "@/shared/ui/badge";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";
import type { Service } from "../types/service.type";
import { formatPrice, ServiceActions, ServiceImage } from "./service-columns";

/** A service on a phone: its price and length, and how it can be booked. */
export function ServiceMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<Service>) {
  const s = row.original;
  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(s))}
      media={<ServiceImage s={s} />}
      title={s.name}
      lines={[
        <span key="price">
          <span className="text-foreground">{formatPrice(s)}</span>
          {` · ${s.durationMinutes} min`}
        </span>,
        <span key="status" className="flex items-center gap-2">
          <Badge variant={getActiveInactiveVariant(s.isActive)}>
            {s.isActive ? "Active" : "Inactive"}
          </Badge>
          <span className="truncate">
            {facts(
              s.isBookableOnline ? "Book online" : "Enquire only",
              s.depositPercent && `${s.depositPercent}% deposit`,
            )}
          </span>
        </span>,
      ]}
      actions={<ServiceActions s={s} />}
    />
  );
}

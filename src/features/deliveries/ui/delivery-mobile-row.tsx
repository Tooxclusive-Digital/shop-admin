"use client";

import { ChevronRight, Loader2, PackageCheck } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import {
  getDeliveryStatusLabel,
  getDeliveryStatusVariant,
} from "@/shared/lib/status-variants";
import type { DeliveryListItem } from "../hooks/use-deliveries";
import { plural } from "../lib/delivery-format";
import { CopyChip } from "./copy-chip";
import {
  DeliveryFlags,
  deliveryTime,
  type DeliveryTableMeta,
} from "./delivery-columns";

/**
 * A delivery on a phone, where riders work: the order and its status, where
 * it's going and for how long, the tracking number to copy, and "I'll take
 * it" on New.
 */
export function DeliveryMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<DeliveryListItem>) {
  const d = row.original;
  const meta = table.options.meta as DeliveryTableMeta;
  const facts = [
    d.area,
    plural(d.itemCount, "item"),
    deliveryTime(d, meta.tab),
  ].filter(Boolean);
  const who = d.courier
    ? [d.courier.name, d.courier.ref].filter(Boolean).join(" · ")
    : d.rider?.name;
  const taking = meta.takingId === d.id;

  return (
    <div
      className="flex cursor-pointer items-center gap-3 px-4 py-3 active:bg-muted/40"
      onClick={() => onRowClick?.(d)}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-medium">{d.orderNumber}</span>
          <Badge variant={getDeliveryStatusVariant(d.status)}>
            {getDeliveryStatusLabel(d.status)}
          </Badge>
          <DeliveryFlags d={d} />
        </div>
        <div className="mt-1 text-[13px] text-muted-foreground tabular-nums">
          {facts.join(" · ")}
        </div>
        {(meta.showRider && who) || (d.failedReason && d.status === "ready") ? (
          <div className="mt-1 text-[13px] text-muted-foreground">
            {meta.showRider && who ? <span>{who}</span> : null}
            {d.failedReason && d.status === "ready" ? (
              <span className="text-destructive">
                {meta.showRider && who ? " · " : ""}
                Tried {plural(d.failedCount, "time")} before
              </span>
            ) : null}
          </div>
        ) : null}
        {d.trackingCode && (
          <CopyChip
            value={d.trackingCode}
            label="Tracking number"
            className="mt-2"
          />
        )}
      </div>
      {meta.onTake ? (
        <Button
          size="sm"
          disabled={!!meta.takingId}
          onClick={(e) => {
            e.stopPropagation();
            meta.onTake?.(d);
          }}
        >
          {taking ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <PackageCheck className="size-4" />
          )}
          I&apos;ll take it
        </Button>
      ) : (
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      )}
    </div>
  );
}

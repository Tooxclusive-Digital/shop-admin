"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Loader2, PackageCheck } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  getDeliveryStatusLabel,
  getDeliveryStatusVariant,
} from "@/shared/lib/status-variants";
import type { DeliveryListItem, DeliveryTab } from "../hooks/use-deliveries";
import { formatWhen, plural, sinceLabel } from "../lib/delivery-format";
import { CopyChip } from "./copy-chip";

/** What the columns and the phone rows need from the page. */
export type DeliveryTableMeta = {
  tab: DeliveryTab;
  /** Managers see who has each one; a rider's own tab doesn't need it. */
  showRider: boolean;
  /** "I'll take it", on New for those who can take deliveries. */
  onTake?: (d: DeliveryListItem) => void;
  takingId?: string | null;
};

/** "waiting 4 min", "out 2 h", or when it finished. */
export function deliveryTime(d: DeliveryListItem, tab: DeliveryTab) {
  if (tab === "done") return formatWhen(d.deliveredAt ?? d.updatedAt);
  const out = d.status === "out" && d.outAt;
  const since = sinceLabel(out ? d.outAt : d.createdAt);
  return since ? `${out ? "Out" : "Waiting"} ${since}` : null;
}

/** The badges beside the status: unpaid, a photo to check. */
export function DeliveryFlags({ d }: { d: DeliveryListItem }) {
  const unpaid =
    !d.paid && d.status !== "delivered" && d.status !== "cancelled";
  return (
    <>
      {unpaid && <Badge variant="danger">Not fully paid</Badge>}
      {d.flagged && <Badge variant="warning">Check: no code</Badge>}
    </>
  );
}

/** Who has it: a courier (with its number), a rider, or nobody. */
function Carrier({ d }: { d: DeliveryListItem }) {
  if (d.courier) {
    return (
      <div className="min-w-0">
        <div className="truncate">{d.courier.name ?? d.rider?.name}</div>
        {d.courier.ref && (
          <div className="truncate text-xs font-normal text-muted-foreground">
            {d.courier.ref}
          </div>
        )}
      </div>
    );
  }
  if (d.rider) {
    return (
      <div className="min-w-0">
        <div className="truncate">{d.isMine ? "You" : d.rider.name}</div>
        {!d.rider.id && (
          <div className="text-xs font-normal text-muted-foreground">
            No account
          </div>
        )}
      </div>
    );
  }
  return <span className="font-normal text-muted-foreground">Nobody yet</span>;
}

/**
 * The Deliveries table: which order and for whom, its tracking number
 * (click to copy), where it's going, who has it, and how long it's been.
 */
export function deliveryColumns(
  meta: DeliveryTableMeta,
): ColumnDef<DeliveryListItem>[] {
  return [
    {
      id: "order",
      header: "Order",
      cell: ({ row }) => {
        const d = row.original;
        return (
          <div className="min-w-0">
            <div>{d.orderNumber}</div>
            {d.customerName && (
              <div className="max-w-48 truncate text-xs font-normal text-muted-foreground">
                {d.customerName}
              </div>
            )}
          </div>
        );
      },
    },
    {
      id: "tracking",
      header: "Tracking number",
      cell: ({ row }) =>
        row.original.trackingCode ? (
          <CopyChip value={row.original.trackingCode} label="Tracking number" />
        ) : (
          <span className="font-normal text-muted-foreground">—</span>
        ),
    },
    {
      id: "to",
      header: "Delivering to",
      cell: ({ row }) => {
        const d = row.original;
        return (
          <div className="min-w-0">
            <div className="max-w-56 truncate">{d.area ?? "—"}</div>
            {d.locationName && (
              <div className="max-w-56 truncate text-xs font-normal text-muted-foreground">
                From {d.locationName}
              </div>
            )}
          </div>
        );
      },
    },
    ...(meta.showRider
      ? [
          {
            id: "carrier",
            header: "With",
            cell: ({ row }) => <Carrier d={row.original} />,
          } satisfies ColumnDef<DeliveryListItem>,
        ]
      : []),
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => {
        const d = row.original;
        const triedBefore = d.failedReason && d.status === "ready";
        return (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={getDeliveryStatusVariant(d.status)}>
                {getDeliveryStatusLabel(d.status)}
              </Badge>
              <DeliveryFlags d={d} />
            </div>
            {triedBefore && (
              <div className="text-xs font-normal text-destructive">
                Tried {plural(d.failedCount, "time")} before
              </div>
            )}
          </div>
        );
      },
    },
    {
      id: "items",
      header: () => <div className="text-right">Items</div>,
      cell: ({ row }) => (
        <div className="text-right tabular-nums">{row.original.itemCount}</div>
      ),
    },
    {
      id: "time",
      header: meta.tab === "done" ? "Finished" : "Time",
      cell: ({ row }) => (
        <span className="font-normal whitespace-nowrap text-muted-foreground tabular-nums">
          {deliveryTime(row.original, meta.tab) ?? "—"}
        </span>
      ),
    },
    ...(meta.onTake
      ? [
          {
            id: "actions",
            header: () => <span className="sr-only">Take</span>,
            cell: ({ row }) => {
              const d = row.original;
              const taking = meta.takingId === d.id;
              return (
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!!meta.takingId}
                    onClick={() => meta.onTake?.(d)}
                  >
                    {taking ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <PackageCheck className="size-4" />
                    )}
                    I&apos;ll take it
                  </Button>
                </div>
              );
            },
          } satisfies ColumnDef<DeliveryListItem>,
        ]
      : []),
  ];
}

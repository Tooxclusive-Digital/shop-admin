"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Loader2, PackageCheck } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { SortableHeader } from "@/shared/ui/sortable-header";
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

/** The moment the Time column counts from: finished, out, or waiting. */
function timeOf(d: DeliveryListItem, tab: DeliveryTab) {
  if (tab === "done") return d.deliveredAt ?? d.updatedAt;
  return d.status === "out" && d.outAt ? d.outAt : d.createdAt;
}

/** "waiting 4 min", "out 2 h", or when it finished. */
export function deliveryTime(d: DeliveryListItem, tab: DeliveryTab) {
  if (tab === "done") return formatWhen(timeOf(d, tab));
  const out = d.status === "out" && d.outAt;
  const since = sinceLabel(timeOf(d, tab));
  return since ? `${out ? "Out" : "Waiting"} ${since}` : null;
}

/** Status sorts the way a delivery moves, not alphabetically. */
const STATUS_ORDER: Record<string, number> = {
  waiting: 0,
  ready: 1,
  out: 2,
  failed: 3,
  delivered: 4,
  cancelled: 5,
};

/** Who has it, for sorting the With column. */
const carrierName = (d: DeliveryListItem) =>
  d.courier?.name ?? d.rider?.name ?? undefined;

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
 * (click to copy), where it's going and from which location, who has it,
 * and how long it's been. Every column but the tracking number sorts.
 */
export function deliveryColumns(
  meta: DeliveryTableMeta,
): ColumnDef<DeliveryListItem>[] {
  return [
    {
      id: "order",
      accessorFn: (d) => d.orderNumber,
      sortingFn: "alphanumeric",
      header: ({ column }) => <SortableHeader column={column} title="Order" />,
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
      enableSorting: false,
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
      accessorFn: (d) => d.area ?? undefined,
      sortUndefined: "last",
      header: ({ column }) => (
        <SortableHeader column={column} title="Delivering to" />
      ),
      cell: ({ row }) => (
        <div className="max-w-56 truncate">{row.original.area ?? "—"}</div>
      ),
    },
    {
      id: "from",
      accessorFn: (d) => d.locationName ?? undefined,
      sortUndefined: "last",
      header: ({ column }) => <SortableHeader column={column} title="From" />,
      cell: ({ row }) => (
        <div className="max-w-48 truncate font-normal">
          {row.original.locationName ?? (
            <span className="text-muted-foreground">—</span>
          )}
        </div>
      ),
    },
    ...(meta.showRider
      ? [
          {
            id: "carrier",
            accessorFn: carrierName,
            sortUndefined: "last",
            header: ({ column }) => (
              <SortableHeader column={column} title="With" />
            ),
            cell: ({ row }) => <Carrier d={row.original} />,
          } satisfies ColumnDef<DeliveryListItem>,
        ]
      : []),
    {
      id: "status",
      accessorFn: (d) => STATUS_ORDER[d.status] ?? 9,
      header: ({ column }) => <SortableHeader column={column} title="Status" />,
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
      accessorFn: (d) => d.itemCount,
      header: ({ column }) => (
        <div className="flex justify-end">
          <SortableHeader column={column} title="Items" />
        </div>
      ),
      cell: ({ row }) => (
        <div className="text-right tabular-nums">{row.original.itemCount}</div>
      ),
    },
    {
      id: "time",
      // Oldest first: on open tabs, what's waited longest.
      accessorFn: (d) => new Date(timeOf(d, meta.tab) ?? 0).getTime(),
      header: ({ column }) => (
        <SortableHeader
          column={column}
          title={meta.tab === "done" ? "Finished" : "Time"}
        />
      ),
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
            enableSorting: false,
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

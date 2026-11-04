"use client";

import { ColumnDef } from "@tanstack/react-table";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { SortableHeader } from "@/shared/ui/sortable-header";
import type { Appointment, AppointmentStatus } from "../types/appointment.type";
import { currencySymbol } from "@/features/booking/services/config/currency-options";

const STATUS_VARIANT: Record<
  AppointmentStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending: "outline",
  confirmed: "default",
  cancelled: "destructive",
  completed: "secondary",
  no_show: "destructive",
};

const STATUS_LABEL: Record<AppointmentStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
  no_show: "No-show",
};

function formatDateTime(iso: string) {
  const date = new Date(iso);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function appointmentColumns(opts: {
  onView: (appointment: Appointment) => void;
}): ColumnDef<Appointment>[] {
  return [
    {
      accessorKey: "startAt",
      header: ({ column }) => <SortableHeader column={column} title="When" />,
      cell: ({ row }) => (
        <div className="text-sm tabular-nums">
          {formatDateTime(row.original.startAt)}
        </div>
      ),
    },
    {
      accessorKey: "guestName",
      header: "Customer",
      cell: ({ row }) => (
        <div className="space-y-1">
          <div className="font-medium">
            <CustomerLink customerId={row.original.customerId}>
              {row.original.guestName}
            </CustomerLink>
          </div>
          <div className="text-xs text-muted-foreground">
            {row.original.guestEmail}
          </div>
        </div>
      ),
    },
    {
      id: "price",
      header: "Price",
      cell: ({ row }) => {
        const a = row.original;
        if (a.priceMinor === null) return "—";
        const symbol = currencySymbol(a.currency);
        return (
          <div className="tabular-nums text-sm">
            {symbol}
            {(a.priceMinor / 100).toLocaleString()}
            {a.depositMinor ? (
              <div className="text-xs text-muted-foreground">
                Deposit: {symbol}
                {(a.depositMinor / 100).toLocaleString()}
              </div>
            ) : null}
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={STATUS_VARIANT[row.original.status]}>
          {row.original.status === "pending" && row.original.requiresApproval
            ? "Awaiting approval"
            : STATUS_LABEL[row.original.status]}
        </Badge>
      ),
    },
    {
      accessorKey: "source",
      header: "Source",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground capitalize">
          {row.original.source}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <div className="text-center">Action</div>,
      cell: ({ row }) => (
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => opts.onView(row.original)}
          >
            View
          </Button>
        </div>
      ),
      enableSorting: false,
    },
  ];
}

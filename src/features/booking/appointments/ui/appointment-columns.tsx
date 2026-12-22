"use client";

import { ColumnDef } from "@tanstack/react-table";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { SortableHeader } from "@/shared/ui/sortable-header";
import type { BadgeVariant } from "@/shared/lib/status-variants";
import type { Appointment, AppointmentStatus } from "../types/appointment.type";
import { currencySymbol } from "@/features/booking/services/config/currency-options";

const STATUS_VARIANT: Record<AppointmentStatus, BadgeVariant> = {
  pending: "warning",
  confirmed: "info",
  cancelled: "danger",
  completed: "success",
  no_show: "danger",
};

const STATUS_LABEL: Record<AppointmentStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
  no_show: "No-show",
};

export function AppointmentStatusBadge({ a }: { a: Appointment }) {
  return (
    <Badge variant={STATUS_VARIANT[a.status]}>
      {a.status === "pending" && a.requiresApproval
        ? "Awaiting approval"
        : STATUS_LABEL[a.status]}
    </Badge>
  );
}

/** "₦20,000", or null when the price wasn't set. */
export function appointmentPrice(a: Appointment, minor: number | null) {
  return minor === null
    ? null
    : `${currencySymbol(a.currency)}${(minor / 100).toLocaleString()}`;
}

export function formatDateTime(iso: string) {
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
        return (
          <div className="tabular-nums text-sm">
            {appointmentPrice(a, a.priceMinor)}
            {a.depositMinor ? (
              <div className="text-xs text-muted-foreground">
                Deposit: {appointmentPrice(a, a.depositMinor)}
              </div>
            ) : null}
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <AppointmentStatusBadge a={row.original} />,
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

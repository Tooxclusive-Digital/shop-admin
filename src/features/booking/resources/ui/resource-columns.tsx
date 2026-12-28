"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import { personTone } from "@/shared/utils/person-tone";
import { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/shared/ui/row-actions";
import { Badge } from "@/shared/ui/badge";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";
import { SortableHeader } from "@/shared/ui/sortable-header";
import type { BookingResource } from "../types/resource.type";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function ResourceAvatar({ r }: { r: BookingResource }) {
  return (
    <div
      className={cn(
        "relative flex size-10 items-center justify-center overflow-hidden rounded-md border text-xs font-medium",
        personTone(r.name),
      )}
    >
      {r.avatarUrl ? (
        <Image src={r.avatarUrl} alt={r.name} fill className="object-cover" />
      ) : (
        initials(r.name)
      )}
    </div>
  );
}

export function ResourceActions({ r }: { r: BookingResource }) {
  return (
    <RowActions
      row={r}
      editHref={`/bookings/services/staff/${r.id}`}
      deleteEndpoint={`/api/booking/resources/${r.id}`}
      refetchKey={["booking-resources"]}
      deleteLabel="Remove"
      deleteTitle="Remove this staff member?"
      deleteDescription={`${r.name} will no longer be bookable. Existing appointments are not affected.`}
      deleteWords={{
        label: "Remove",
        busyLabel: "Removing",
        doneLabel: "Removed",
      }}
    />
  );
}

/** The row opens the staff member (see ResourcesTable), as services' rows do. */
export function resourceColumns(): ColumnDef<BookingResource>[] {
  return [
    {
      accessorKey: "avatarUrl",
      header: () => <div className="w-10 text-center">#</div>,
      cell: ({ row }) => <ResourceAvatar r={row.original} />,
      enableSorting: false,
    },
    {
      accessorKey: "name",
      header: ({ column }) => <SortableHeader column={column} title="Name" />,
      cell: ({ row }) => (
        <div className="space-y-1">
          <div className="font-medium">{row.original.name}</div>
          {row.original.role && (
            <div className="text-xs text-muted-foreground">
              {row.original.role}
            </div>
          )}
        </div>
      ),
    },
    {
      accessorKey: "timezone",
      header: "Timezone",
      cell: ({ row }) => <div className="text-sm">{row.original.timezone}</div>,
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={getActiveInactiveVariant(row.original.isActive)}>
          {row.original.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: () => <p className="ml-auto pr-4 text-right">Actions</p>,
      cell: ({ row }) => <ResourceActions r={row.original} />,
      enableSorting: false,
    },
  ];
}

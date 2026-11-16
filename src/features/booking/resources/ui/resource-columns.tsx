"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import { personTone } from "@/shared/utils/person-tone";
import { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/shared/ui/row-actions";
import { Badge } from "@/shared/ui/badge";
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

/** The row opens the staff member (see ResourcesTable), as services' rows do. */
export function resourceColumns(): ColumnDef<BookingResource>[] {
  return [
    {
      accessorKey: "avatarUrl",
      header: () => <div className="w-10 text-center">#</div>,
      cell: ({ row }) => {
        const url = row.original.avatarUrl;
        return (
          <div
            className={cn(
              "relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-md border text-xs font-medium",
              personTone(row.original.name),
            )}
          >
            {url ? (
              <Image
                src={url}
                alt={row.original.name}
                fill
                className="object-cover"
              />
            ) : (
              initials(row.original.name)
            )}
          </div>
        );
      },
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
        <Badge variant={row.original.isActive ? "default" : "secondary"}>
          {row.original.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: () => <p className="ml-auto pr-4 text-right">Actions</p>,
      cell: ({ row }) => (
        <RowActions
          row={row.original}
          editHref={`/bookings/services/staff/${row.original.id}`}
          deleteEndpoint={`/api/booking/resources/${row.original.id}`}
          refetchKey={["booking-resources"]}
          deleteLabel="Remove"
          deleteTitle="Remove this staff member?"
          deleteDescription={`${row.original.name} will no longer be bookable. Existing appointments are not affected.`}
          successMessage="Staff member removed"
        />
      ),
      enableSorting: false,
    },
  ];
}

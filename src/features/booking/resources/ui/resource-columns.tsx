"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { SortableHeader } from "@/shared/ui/sortable-header";
import type { BookingResource } from "../types/resource.type";

export function resourceColumns(opts: {
  onEdit: (resource: BookingResource) => void;
  onDelete: (resource: BookingResource) => void;
  onManageAvailability: (resource: BookingResource) => void;
}): ColumnDef<BookingResource>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => <SortableHeader column={column} title="Name" />,
      cell: ({ row }) => (
        <div className="space-y-1">
          <div className="font-medium">{row.original.name}</div>
          {row.original.role && (
            <div className="text-xs text-muted-foreground">{row.original.role}</div>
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
      header: () => <div className="text-center">Action</div>,
      cell: ({ row }) => (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => opts.onManageAvailability(row.original)}
          >
            Availability
          </Button>
          <Button variant="outline" size="sm" onClick={() => opts.onEdit(row.original)}>
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => opts.onDelete(row.original)}
          >
            Remove
          </Button>
        </div>
      ),
      enableSorting: false,
    },
  ];
}

"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { SortableHeader } from "@/shared/ui/sortable-header";
import type { ServiceAddon } from "../types/service-addon.type";

export function serviceAddonColumns(opts: {
  onEdit: (addon: ServiceAddon) => void;
  onDelete: (addon: ServiceAddon) => void;
}): ColumnDef<ServiceAddon>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => <SortableHeader column={column} title="Name" />,
      cell: ({ row }) => <div className="font-medium">{row.original.name}</div>,
    },
    {
      accessorKey: "priceMinor",
      header: "Price",
      cell: ({ row }) => (
        <div className="tabular-nums">
          {new Intl.NumberFormat(undefined, {
            style: "currency",
            currency: row.original.currency,
            minimumFractionDigits: 2,
          }).format(row.original.priceMinor / 100)}
        </div>
      ),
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
          <Button variant="outline" size="sm" onClick={() => opts.onEdit(row.original)}>
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => opts.onDelete(row.original)}
          >
            Delete
          </Button>
        </div>
      ),
      enableSorting: false,
    },
  ];
}

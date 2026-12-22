// features/pickup/components/pickup-location-columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import { RowActions } from "@/shared/ui/row-actions";
import type { PickupLocation } from "../types/pickup-location.type";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";

export const pickupLocationColumns = ({
  onEdit,
  canEdit = true,
}: {
  onEdit: (row: PickupLocation) => void;
  canEdit?: boolean;
}): ColumnDef<PickupLocation>[] => [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
  },
  {
    accessorKey: "state",
    header: "State",
    cell: ({ row }) => row.original.state ?? "—",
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
    accessorKey: "inventoryLocationId",
    header: "Stock comes from",
    cell: ({ row }) => row.original.inventoryName ?? "—",
  },
  {
    id: "actions",
    cell: ({ row }) => (
      <RowActions
        row={row.original}
        onEdit={() => onEdit(row.original)}
        // use your backend: PATCH /:id/deactivate (RowActions might assume DELETE; if so, use a custom action button instead)
        deleteEndpoint={`/api/pickup/admin/${row.original.id}`}
        refetchKey="pickup locations"
        canEdit={canEdit}
        canDelete={canEdit}
      />
    ),
  },
];

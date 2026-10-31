"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import type { ShippingOption } from "../hooks/use-shipping-options";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";
import { ShippingFeeSummary } from "./shipping-fee-summary";
import { shippingCoverageLabel } from "./shipping-coverage";
import { ShippingOptionActions } from "./shipping-option-actions";

export const shippingOptionColumns = ({
  onEdit,
  onDelete,
  onToggle,
  canUpdate = true,
  canDelete = true,
  money,
}: {
  onEdit: (row: ShippingOption) => void;
  onDelete: (row: ShippingOption) => void;
  onToggle: (row: ShippingOption) => void;
  canUpdate?: boolean;
  canDelete?: boolean;
  money: (value: unknown, currency?: string | null) => string;
}): ColumnDef<ShippingOption>[] => [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
  },
  {
    id: "coverage",
    header: "Coverage",
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {shippingCoverageLabel(row.original)}
      </span>
    ),
  },
  {
    accessorKey: "price",
    header: "Fee",
    cell: ({ row }) => <ShippingFeeSummary opt={row.original} money={money} />,
  },
  {
    accessorKey: "isActive",
    header: "Status",
    // Read-only: the row opens the editor, so switching an option on or
    // off is in the row menu rather than on a badge inside the row.
    cell: ({ row }) => (
      <Badge variant={getActiveInactiveVariant(row.original.isActive)}>
        {row.original.isActive ? "Active" : "Inactive"}
      </Badge>
    ),
  },
  {
    id: "actions",
    header: () => <p className="text-right ml-auto pr-4">Actions</p>,
    cell: ({ row }) => (
      <div className="flex items-center justify-end pr-4">
        <ShippingOptionActions
          opt={row.original}
          onEdit={onEdit}
          onToggle={onToggle}
          onDelete={onDelete}
          canUpdate={canUpdate}
          canDelete={canDelete}
        />
      </div>
    ),
  },
];

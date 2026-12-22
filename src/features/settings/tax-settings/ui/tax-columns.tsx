"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import { RowActions } from "@/shared/ui/row-actions";
import { Button } from "@/shared/ui/button";
import type { Tax } from "../types/tax.type";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";

/** 750 basis points is "7.5%", not "7.50%". */
export const formatRate = (rateBps: number) =>
  `${Number((rateBps / 100).toFixed(2))}%`;

export const taxColumns = ({
  onEdit,
  onSetDefault,
  canEdit = true,
  canDelete = true,
}: {
  onEdit: (row: Tax) => void;
  onSetDefault: (row: Tax) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}): ColumnDef<Tax>[] => [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
  },
  {
    accessorKey: "rateBps",
    header: "Rate",
    cell: ({ row }) => (
      <span className="tabular-nums">{formatRate(row.original.rateBps)}</span>
    ),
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
    id: "default",
    header: "Default",
    cell: ({ row }) =>
      row.original.isDefault ? (
        <Badge variant="outline">Default</Badge>
      ) : canEdit ? (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onSetDefault(row.original)}
        >
          Set default
        </Button>
      ) : null,
  },
  {
    id: "type",
    header: "Prices",
    cell: ({ row }) =>
      row.original.isInclusive ? "Tax included" : "Tax added on top",
  },

  {
    id: "channels",
    header: "Applies to",
    // Visible on the row so a merchant can see which tax reaches
    // customers without opening each one — the whole point of having
    // more than one tax.
    cell: ({ row }) => {
      const t = row.original;
      const channels = [
        (t.applyToWebsite ?? false) ? "Website" : null,
        (t.applyToPos ?? true) ? "Point of Sale" : null,
      ].filter(Boolean) as string[];

      if (!channels.length) {
        return <span className="text-muted-foreground">Nowhere</span>;
      }

      return channels.join(", ");
    },
  },

  {
    id: "actions",
    cell: ({ row }) => (
      <RowActions
        row={row.original}
        onEdit={() => onEdit(row.original)}
        deleteEndpoint={`/api/taxes/${row.original.id}`} // DELETE deactivate
        refetchKey={["billing", "taxes", "list", "all"]}
        canEdit={canEdit}
        canDelete={canDelete}
      />
    ),
  },
];

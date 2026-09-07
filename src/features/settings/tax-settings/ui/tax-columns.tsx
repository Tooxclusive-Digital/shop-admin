"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import { RowActions } from "@/shared/ui/row-actions";
import { Button } from "@/shared/ui/button";
import type { Tax } from "../types/tax.type";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";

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
  { accessorKey: "name", header: "Name" },
  {
    accessorKey: "rateBps",
    header: "Rate",
    cell: ({ row }) => `${(row.original.rateBps / 100).toFixed(2)}%`,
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
    header: "Type",
    cell: ({ row }) => (
      <div className="flex gap-2">
        {row.original.isInclusive ? (
          <Badge variant="outline">Inclusive</Badge>
        ) : (
          <Badge variant="secondary">Exclusive</Badge>
        )}
        {row.original.isDefault ? <Badge>Default</Badge> : null}
      </div>
    ),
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
        (t.applyToPos ?? true) ? "POS" : null,
      ].filter(Boolean) as string[];

      if (!channels.length) {
        return <span className="text-xs text-muted-foreground">None</span>;
      }

      return (
        <div className="flex flex-wrap gap-1.5">
          {channels.map((c) => (
            <Badge key={c} variant="secondary">
              {c}
            </Badge>
          ))}
        </div>
      );
    },
  },

  {
    id: "actions",
    header: () => <p className="text-right ml-auto pr-4">Actions</p>,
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

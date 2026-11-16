"use client";

import { ColumnDef, Row } from "@tanstack/react-table";
import { Category } from "../types/category.type";
import { SortableHeader } from "@/shared/ui/sortable-header";
import { Badge } from "@/shared/ui/badge";
import { RowActions } from "@/shared/ui/row-actions";
import Image from "next/image";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";

type Props = {
  onEdit: (row: Category) => void;
  getParentName?: (parentId: string | null) => string;
  canDelete: boolean;
};

export function categoryColumns({
  onEdit,
  getParentName,
  canDelete,
}: Props): ColumnDef<Category>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => <SortableHeader column={column} title="Name" />,
      cell: ({ row }) => {
        const cat = row.original;
        const url = row.original.imageUrl;
        const parentLabel =
          cat.parentId && getParentName ? getParentName(cat.parentId) : null;

        return (
          <div className="flex gap-2 items-center">
            <div className="relative h-10 w-10 overflow-hidden rounded-md border bg-muted">
              {url ? (
                <Image
                  src={url}
                  alt={row.original.name}
                  fill
                  className="object-cover"
                />
              ) : null}
            </div>
            <div>
              <div className="font-medium">{cat.name}</div>
              <div className="text-xs text-muted-foreground">
                {parentLabel ? `Parent: ${parentLabel}` : "No parent"}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "productCount",
      header: ({ column }) => (
        <SortableHeader column={column} title="Products" />
      ),
      cell: ({ row }) => (
        <div className="font-mono text-sm">{row.getValue("productCount")}</div>
      ),
    },
    {
      accessorKey: "isActive",
      header: ({ column }) => <SortableHeader column={column} title="Status" />,
      cell: ({ row }) => {
        const active = row.original.isActive;
        return (
          <Badge
            variant={getActiveInactiveVariant(active)}
            className="h-5 px-2 text-[11px]"
          >
            {active ? "Active" : "Inactive"}
          </Badge>
        );
      },
    },
    ...(canDelete
      ? [
          {
            id: "actions",
            header: () => <div className="text-right">Actions</div>,
            cell: ({ row }: { row: Row<Category> }) => (
              <RowActions
                row={row.original}
                onEdit={onEdit}
                deleteEndpoint={`/api/catalog/categories/${row.original.id}`}
                refetchKey="categories"
              />
            ),
          } satisfies ColumnDef<Category>,
        ]
      : []),
  ];
}

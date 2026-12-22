"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import { RowActions } from "@/shared/ui/row-actions";
import type { DiscountCode } from "../types/discount.type";
import { getDiscountStatusVariant } from "@/shared/lib/status-variants";
import { SortableHeader } from "@/shared/ui/sortable-header";

const TYPE_LABEL: Record<DiscountCode["type"], string> = {
  percentage: "Percentage",
  fixed: "Fixed amount",
  free_shipping: "Free shipping",
};

export function formatValue(row: DiscountCode) {
  if (row.type === "free_shipping") return "Free shipping";
  if (row.type === "percentage") return `${Number(row.value ?? 0)}%`;
  return `₦${Number(row.value ?? 0).toLocaleString()}`;
}

function isExpired(row: DiscountCode) {
  return !!row.endsAt && new Date(row.endsAt) < new Date();
}

export function DiscountStatusBadge({ r }: { r: DiscountCode }) {
  const expired = isExpired(r);
  return (
    <Badge
      variant={getDiscountStatusVariant({
        isActive: r.isActive,
        isExpired: expired,
      })}
    >
      {expired ? "Expired" : r.isActive ? "Active" : "Inactive"}
    </Badge>
  );
}

export const discountColumns = ({
  onEdit,
  onViewRedemptions,
  canEdit = true,
  canDelete = true,
}: {
  onEdit: (row: DiscountCode) => void;
  onViewRedemptions: (row: DiscountCode) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}): ColumnDef<DiscountCode>[] => [
  {
    accessorKey: "code",
    header: ({ column }) => <SortableHeader column={column} title="Code" />,
    cell: ({ row }) => (
      <div className="space-y-0.5">
        <div className="font-mono font-medium">{row.original.code}</div>
        {row.original.description && (
          <div className="text-xs text-muted-foreground">
            {row.original.description}
          </div>
        )}
      </div>
    ),
  },
  {
    id: "type",
    header: "Type",
    cell: ({ row }) => (
      <div className="text-sm space-y-0.5">
        <div>{TYPE_LABEL[row.original.type]}</div>
        <div className="text-xs text-muted-foreground">
          {formatValue(row.original)}
        </div>
      </div>
    ),
  },
  {
    id: "usage",
    accessorFn: (r) => Number(r.timesRedeemed ?? 0),
    header: ({ column }) => <SortableHeader column={column} title="Usage" />,
    cell: ({ row }) => {
      const r = row.original;
      return (
        <span className="text-sm">
          {r.timesRedeemed}
          {r.usageLimitTotal != null ? ` / ${r.usageLimitTotal}` : ""}
        </span>
      );
    },
  },
  {
    id: "eligibility",
    header: "Eligibility",
    cell: ({ row }) => (
      <span className="text-sm">
        {row.original.eligibility === "first_time_customer"
          ? "First-time customers"
          : "All customers"}
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => <DiscountStatusBadge r={row.original} />,
  },
  {
    id: "actions",
    header: () => <p className="text-right ml-auto pr-4">Actions</p>,
    cell: ({ row }) => (
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          className="text-xs text-muted-foreground underline underline-offset-2"
          data-tour="discount-usage"
          onClick={() => onViewRedemptions(row.original)}
        >
          Usage
        </button>
        <RowActions
          row={row.original}
          onEdit={() => onEdit(row.original)}
          deleteEndpoint={`/api/discounts/${row.original.id}?storeId=${row.original.storeId}`}
          refetchKey={["marketing", "discounts"]}
          canEdit={canEdit}
          canDelete={canDelete}
        />
      </div>
    ),
  },
];

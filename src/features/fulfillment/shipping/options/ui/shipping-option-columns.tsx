"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Country } from "country-state-city";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { FaPen, FaTrash } from "react-icons/fa6";
import type { ShippingOption } from "../hooks/use-shipping-options";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";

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
    cell: ({ row }) => {
      const opt = row.original;
      const country = opt.countryCode
        ? Country.getCountryByCode(opt.countryCode)
        : null;
      const countryLabel = country ? `${country.flag} ${country.name}` : null;

      if (opt.states.length === 0) {
        return (
          <span className="text-muted-foreground">
            {countryLabel ? `All of ${countryLabel}` : "Any country"}
          </span>
        );
      }
      const statesLabel = opt.area
        ? `${opt.states[0]} · ${opt.area}`
        : opt.states.length <= 4
          ? opt.states.join(", ")
          : `${opt.states.slice(0, 4).join(", ")} +${opt.states.length - 4} more`;
      return (
        <span className="text-muted-foreground">
          {countryLabel ? `${countryLabel} — ${statesLabel}` : statesLabel}
        </span>
      );
    },
  },
  {
    accessorKey: "price",
    header: "Fee",
    cell: ({ row }) => money(row.original.price),
  },
  {
    accessorKey: "isActive",
    header: "Status",
    cell: ({ row }) =>
      canUpdate ? (
        <button
          type="button"
          onClick={() => onToggle(row.original)}
          className="focus:outline-none"
          title={row.original.isActive ? "Click to deactivate" : "Click to activate"}
        >
          <Badge
            variant={getActiveInactiveVariant(row.original.isActive)}
            className="cursor-pointer"
          >
            {row.original.isActive ? "Active" : "Inactive"}
          </Badge>
        </button>
      ) : (
        <Badge variant={getActiveInactiveVariant(row.original.isActive)}>
          {row.original.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
  },
  {
    id: "actions",
    header: () => <p className="text-right ml-auto pr-1">Actions</p>,
    cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        {canUpdate && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => onEdit(row.original)}
          >
            <FaPen className="h-3.5 w-3.5" />
          </Button>
        )}
        {canDelete && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive"
            onClick={() => onDelete(row.original)}
          >
            <FaTrash className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    ),
  },
];

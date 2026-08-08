"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { SortableHeader } from "@/shared/ui/sortable-header";
import type { Service } from "../types/service.type";
import { currencySymbol } from "../config/currency-options";

function formatPrice(service: Service) {
  if (service.pricingType === "custom" || service.priceMinor === null) {
    return "Enquire";
  }

  const symbol = currencySymbol(service.currency);
  const amount = `${symbol}${(service.priceMinor / 100).toLocaleString()}`;

  if (service.pricingType === "perPerson") return `${amount} / person`;
  if (service.pricingType === "fromPrice") return `From ${amount}`;
  return `${amount}${service.priceSuffix ? ` ${service.priceSuffix}` : ""}`;
}

export function serviceColumns(opts: {
  onEdit: (service: Service) => void;
  onDelete: (service: Service) => void;
}): ColumnDef<Service>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => <SortableHeader column={column} title="Name" />,
      cell: ({ row }) => (
        <div className="space-y-1">
          <div className="font-medium">{row.original.name}</div>
          <div className="text-xs text-muted-foreground">
            {row.original.durationMinutes} min
          </div>
        </div>
      ),
    },
    {
      id: "price",
      header: "Price",
      cell: ({ row }) => (
        <div className="tabular-nums">{formatPrice(row.original)}</div>
      ),
    },
    {
      accessorKey: "depositPercent",
      header: "Deposit",
      cell: ({ row }) => {
        const pct = row.original.depositPercent;
        return pct ? <div className="tabular-nums">{pct}%</div> : "—";
      },
    },
    {
      accessorKey: "isBookableOnline",
      header: "Bookable",
      cell: ({ row }) => (
        <Badge variant={row.original.isBookableOnline ? "default" : "secondary"}>
          {row.original.isBookableOnline ? "Online" : "Enquire only"}
        </Badge>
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

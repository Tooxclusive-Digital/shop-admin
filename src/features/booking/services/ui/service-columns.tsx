"use client";

import Image from "next/image";
import { ColumnDef } from "@tanstack/react-table";
import { RowActions } from "@/shared/ui/row-actions";
import { Badge } from "@/shared/ui/badge";
import { SortableHeader } from "@/shared/ui/sortable-header";
import type { Service } from "../types/service.type";
import { moneyFormatter } from "@/shared/utils/format-money";

function formatPrice(service: Service) {
  if (service.pricingType === "custom" || service.priceMinor === null) {
    return "Enquire";
  }

  const amount = moneyFormatter(service.currency).format(
    service.priceMinor / 100,
  );

  if (service.pricingType === "perPerson") return `${amount} / person`;
  if (service.pricingType === "fromPrice") return `From ${amount}`;
  return `${amount}${service.priceSuffix ? ` ${service.priceSuffix}` : ""}`;
}

export function serviceColumns(): ColumnDef<Service>[] {
  return [
    {
      accessorKey: "imageUrl",
      header: () => <div className="w-10 text-center">#</div>,
      cell: ({ row }) => {
        const url = row.original.imageUrl;
        return (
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
        );
      },
      enableSorting: false,
    },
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
        <Badge
          variant={row.original.isBookableOnline ? "default" : "secondary"}
        >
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
      header: () => <p className="ml-auto pr-4 text-right">Actions</p>,
      cell: ({ row }) => (
        <RowActions
          row={row.original}
          editHref={`/bookings/services/${row.original.id}`}
          deleteEndpoint={`/api/booking/services/${row.original.id}`}
          refetchKey={["booking-services"]}
          deleteTitle="Delete this service?"
          deleteDescription={`${row.original.name} will no longer be bookable from your storefront. This cannot be undone.`}
          successMessage="Service deleted"
        />
      ),
      enableSorting: false,
    },
  ];
}

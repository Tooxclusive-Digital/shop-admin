"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import { SortableHeader } from "@/shared/ui/sortable-header";
import type { AccountsReceivableRow } from "../../overview/types/commerce-analytics.type";
import { moneyFormatter } from "@/shared/utils/format-money";

function formatFromMinor(minor: unknown, currency: string): string {
  if (minor == null) return "—";
  const n = Number(minor);
  if (Number.isNaN(n)) return "—";
  return moneyFormatter(currency).format(n / 100);
}

function Amount({
  minor,
  currency,
  dim,
  tone,
}: {
  minor: number;
  currency: string;
  dim?: boolean;
  tone?: "amber" | "red";
}) {
  if (!minor) return <span className="text-muted-foreground">—</span>;

  const toneCls =
    tone === "red"
      ? "text-red-600 font-semibold"
      : tone === "amber"
        ? "text-amber-600"
        : dim
          ? "text-muted-foreground"
          : undefined;

  return <span className={toneCls}>{formatFromMinor(minor, currency)}</span>;
}

/** Right-aligned numeric column, since every aging bucket looks the same. */
function bucketColumn(
  key: keyof AccountsReceivableRow,
  label: string,
  opts?: { dim?: boolean; tone?: "amber" | "red" },
): ColumnDef<AccountsReceivableRow> {
  return {
    accessorKey: key,
    header: ({ column }) => (
      <div className="flex justify-end">
        <SortableHeader column={column} title={label} />
      </div>
    ),
    cell: ({ row }) => (
      <div className="text-right tabular-nums">
        <Amount
          minor={row.original[key] as number}
          currency={row.original.currency}
          dim={opts?.dim}
          tone={opts?.tone}
        />
      </div>
    ),
  };
}

export const accountsReceivableColumns: ColumnDef<AccountsReceivableRow>[] = [
  {
    accessorKey: "customerName",
    header: ({ column }) => <SortableHeader column={column} title="Customer" />,
    cell: ({ row }) => {
      const r = row.original;
      return (
        <div className="min-w-0 max-w-60">
          <div className="truncate font-medium" title={r.customerName}>
            <CustomerLink customerId={r.customerId}>
              {r.customerName}
            </CustomerLink>
          </div>
          <div className="text-[10px] text-muted-foreground">
            {r.invoiceCount} invoice{r.invoiceCount === 1 ? "" : "s"}
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "outstandingMinor",
    header: ({ column }) => (
      <div className="flex justify-end">
        <SortableHeader column={column} title="Owing" />
      </div>
    ),
    cell: ({ row }) => (
      <div className="text-right font-semibold tabular-nums">
        {formatFromMinor(row.original.outstandingMinor, row.original.currency)}
      </div>
    ),
  },
  bucketColumn("currentMinor", "Current", { dim: true }),
  bucketColumn("d1to30Minor", "1–30"),
  bucketColumn("d31to60Minor", "31–60"),
  bucketColumn("d61to90Minor", "61–90", { tone: "amber" }),
  bucketColumn("d90PlusMinor", "90+", { tone: "red" }),
  bucketColumn("noDueDateMinor", "No due date", { dim: true }),
];

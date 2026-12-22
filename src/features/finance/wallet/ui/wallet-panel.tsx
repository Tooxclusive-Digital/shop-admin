"use client";

import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { Globe } from "lucide-react";
import {
  DataTable,
  type DataTableMobileRowProps,
} from "@/shared/ui/data-table";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { Badge } from "@/shared/ui/badge";
import { useFormatMoney } from "@/shared/utils/format-money";
import type {
  WalletEntry,
  WalletOverview,
  WalletPayout,
} from "../types/wallet.type";
import { PayoutFigure } from "@/features/finance/payouts/ui/payout-figure";
import {
  formatPayoutDate,
  PayoutStatusBadge,
} from "@/features/finance/payouts/ui/payout-columns";

type FromMinor = (minor: unknown, currency?: string | null) => string;

/** A sale with its commission, as one line. */
type SaleRow = {
  id: string;
  createdAt: string;
  orderId: string | null;
  orderNumber: string | null;
  label: string;
  saleMinor: number;
  commissionMinor: number;
  netMinor: number;
  status: "held" | "available" | "in_payout" | "paid";
  currency: string;
};

type BadgeVariant = React.ComponentProps<typeof Badge>["variant"];

const STATUS: Record<
  SaleRow["status"],
  { label: string; variant: BadgeVariant }
> = {
  held: { label: "Held", variant: "muted" },
  available: { label: "Next payout", variant: "warning" },
  in_payout: { label: "In a payout", variant: "info" },
  paid: { label: "Paid", variant: "success" },
};

const KIND_LABEL: Record<string, string> = {
  refund: "Refund",
  chargeback: "Chargeback",
  chargeback_reversal: "Chargeback won",
  adjustment: "Adjustment",
};

function rowStatus(e: WalletEntry): SaleRow["status"] {
  if (e.status === "available") return e.payoutId ? "in_payout" : "available";
  return e.status;
}

// Pairs each sale with its commission (same order and state); anything
// else (a refund, an adjustment) is a line of its own.
function toRows(entries: WalletEntry[]): SaleRow[] {
  const commissions = entries.filter((e) => e.kind === "commission");
  const rows: SaleRow[] = [];
  for (const e of entries) {
    if (e.kind === "commission") continue;
    const commission =
      e.kind === "sale"
        ? commissions.find(
            (c) => c.orderId === e.orderId && c.payoutId === e.payoutId,
          )
        : undefined;
    const commissionMinor = commission ? -commission.amountMinor : 0;
    rows.push({
      id: e.id,
      createdAt: e.createdAt,
      orderId: e.orderId,
      orderNumber: e.orderNumber,
      label: e.kind === "sale" ? "Sale" : (KIND_LABEL[e.kind] ?? e.kind),
      saleMinor: e.amountMinor,
      commissionMinor,
      netMinor: e.amountMinor - commissionMinor,
      status: rowStatus(e),
      currency: e.currency,
    });
  }
  return rows;
}

const Right = ({ children }: { children: React.ReactNode }) => (
  <div className="text-right tabular-nums">{children}</div>
);

function saleColumns(fromMinor: FromMinor): ColumnDef<SaleRow>[] {
  return [
    {
      accessorKey: "createdAt",
      header: () => "Date",
      cell: ({ row }) => formatPayoutDate(row.original.createdAt),
    },
    {
      accessorKey: "orderNumber",
      header: () => "Order",
      cell: ({ row }) =>
        row.original.orderNumber ? (
          <span className="font-medium">#{row.original.orderNumber}</span>
        ) : (
          <span className="text-muted-foreground">{row.original.label}</span>
        ),
    },
    {
      accessorKey: "status",
      header: () => "Status",
      cell: ({ row }) => {
        const s = STATUS[row.original.status];
        return <Badge variant={s.variant}>{s.label}</Badge>;
      },
    },
    {
      accessorKey: "saleMinor",
      header: () => <Right>Amount</Right>,
      cell: ({ row }) => (
        <Right>
          {fromMinor(row.original.saleMinor, row.original.currency)}
        </Right>
      ),
    },
    {
      accessorKey: "commissionMinor",
      header: () => <Right>Commission</Right>,
      cell: ({ row }) => (
        <Right>
          {row.original.commissionMinor
            ? fromMinor(row.original.commissionMinor, row.original.currency)
            : "—"}
        </Right>
      ),
    },
    {
      accessorKey: "netMinor",
      header: () => <Right>You get</Right>,
      cell: ({ row }) => (
        <Right>
          <span className="font-semibold">
            {fromMinor(row.original.netMinor, row.original.currency)}
          </span>
        </Right>
      ),
    },
  ];
}

function payoutColumns(fromMinor: FromMinor): ColumnDef<WalletPayout>[] {
  return [
    {
      accessorKey: "createdAt",
      header: () => "Date",
      cell: ({ row }) =>
        formatPayoutDate(row.original.paidAt ?? row.original.createdAt),
    },
    {
      accessorKey: "status",
      header: () => "Status",
      cell: ({ row }) => <PayoutStatusBadge status={row.original.status} />,
    },
    {
      accessorKey: "itemCount",
      header: () => <Right>Sales</Right>,
      cell: ({ row }) => <Right>{row.original.itemCount}</Right>,
    },
    {
      accessorKey: "commissionMinor",
      header: () => <Right>Commission</Right>,
      cell: ({ row }) => (
        <Right>
          {fromMinor(row.original.commissionMinor, row.original.currency)}
        </Right>
      ),
    },
    {
      accessorKey: "paidOutMinor",
      header: () => <Right>Paid to bank</Right>,
      cell: ({ row }) => (
        <Right>
          <span className="font-semibold">
            {fromMinor(row.original.paidOutMinor, row.original.currency)}
          </span>
        </Right>
      ),
    },
  ];
}

/** A sale on a phone: its order and what was taken off; what you get. */
function SaleMobileRow({ row, onRowClick }: DataTableMobileRowProps<SaleRow>) {
  const r = row.original;
  const { fromMinor } = useFormatMoney();
  const s = STATUS[r.status];
  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(r))}
      title={r.orderNumber ? `#${r.orderNumber}` : r.label}
      lines={[
        formatPayoutDate(r.createdAt),
        r.commissionMinor
          ? facts(
              `Sale ${fromMinor(r.saleMinor, r.currency)}`,
              `Commission ${fromMinor(r.commissionMinor, r.currency)}`,
            )
          : null,
      ]}
      amount={fromMinor(r.netMinor, r.currency)}
      status={<Badge variant={s.variant}>{s.label}</Badge>}
    />
  );
}

/** A payout on a phone: when, for how many sales, and what reached the bank. */
function WalletPayoutMobileRow({ row }: DataTableMobileRowProps<WalletPayout>) {
  const p = row.original;
  const { fromMinor } = useFormatMoney();
  return (
    <MobileListRow
      title={formatPayoutDate(p.paidAt ?? p.createdAt)}
      lines={[
        `${p.itemCount} sale${p.itemCount === 1 ? "" : "s"}`,
        `Commission ${fromMinor(p.commissionMinor, p.currency)}`,
      ]}
      amount={fromMinor(p.paidOutMinor, p.currency)}
      status={<PayoutStatusBadge status={p.status} />}
    />
  );
}

/**
 * The Wallet page's figures and lists: sales SalesCenta made for this
 * merchant as the seller (shoppers who paid in their own currency), what
 * it owes for them, and the payouts it has sent.
 */
export function WalletPanel({
  wallet,
  accountCard,
  rangeLabel,
}: {
  wallet: WalletOverview;
  /** The payout account, beside the figures. */
  accountCard: React.ReactNode;
  rangeLabel: string;
}) {
  const router = useRouter();
  const { fromMinor } = useFormatMoney();
  const { balances, currency } = wallet;
  const rows = toRows(wallet.entries);
  // In the range, like Local's "Paid out"; held and next payout are now.
  const paidInRangeMinor = wallet.payouts
    .filter((p) => p.status === "success")
    .reduce((sum, p) => sum + p.paidOutMinor, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-4">
        <div className="grid grid-cols-1 gap-3 rounded-xl border bg-card p-4 sm:grid-cols-3 sm:gap-6 sm:p-5 lg:col-span-3">
          <PayoutFigure
            label="Held"
            value={fromMinor(balances.heldMinor, currency)}
            note="Released 14 days after an order is fulfilled"
          />
          <PayoutFigure
            label="Next payout"
            value={fromMinor(
              balances.availableMinor + balances.inPayoutMinor,
              currency,
            )}
            note="SalesCenta pays out on Mondays"
          />
          <PayoutFigure
            label="Paid to you"
            value={fromMinor(paidInRangeMinor, currency)}
            note={rangeLabel}
          />
        </div>
        <div className="lg:col-span-1">{accountCard}</div>
      </div>

      <DataTable
        columns={saleColumns(fromMinor)}
        data={rows}
        mobileRow={SaleMobileRow}
        onRowClick={(r) => router.push(`/sales/orders/${r.orderId}`)}
        canClickRow={(r) => !!r.orderId}
        emptyState={{
          icon: <Globe />,
          title: "No international sales in this period",
          description:
            "Shoppers abroad who pay in their own currency show here, with what SalesCenta owes you for each sale.",
        }}
      />

      {wallet.payouts.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold">Payouts from SalesCenta</h2>
          <DataTable
            columns={payoutColumns(fromMinor)}
            data={wallet.payouts}
            mobileRow={WalletPayoutMobileRow}
          />
        </div>
      )}
    </div>
  );
}

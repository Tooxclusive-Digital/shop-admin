"use client";

import { RELATED_LINK } from "@/shared/config/link-styles";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import type { PayoutTransaction } from "../types/payout.type";

type FromMinor = (minor: unknown, currency?: string | null) => string;

const CHANNEL_LABEL: Record<string, string> = {
  card: "Card",
  bank_transfer: "Bank transfer",
  bank: "Bank",
  ussd: "USSD",
  qr: "QR",
  mobile_money: "Mobile money",
  apple_pay: "Apple Pay",
};

export function channelLabel(channel: string | null) {
  return channel ? (CHANNEL_LABEL[channel] ?? channel) : null;
}

export function paidAtLabel(paidAt: string | null) {
  return paidAt ? format(parseISO(paidAt), "dd MMM yyyy, HH:mm") : "—";
}

export function totalFeesMinor(t: PayoutTransaction): number | null {
  if (t.paystackFeeMinor === null && t.platformFeeMinor === null) return null;
  return (t.paystackFeeMinor ?? 0) + (t.platformFeeMinor ?? 0);
}

export function PayoutOrderLink({ t }: { t: PayoutTransaction }) {
  if (!t.orderId) return <span>{t.reference || "—"}</span>;
  return (
    <Link
      href={`/sales/orders/${t.orderId}`}
      className={RELATED_LINK}
      onClick={(e) => e.stopPropagation()}
    >
      {t.orderNumber ?? t.reference}
    </Link>
  );
}

const Right = ({ children }: { children: React.ReactNode }) => (
  <div className="text-right tabular-nums">{children}</div>
);

export function payoutTransactionColumns(
  fromMinor: FromMinor,
  currency: string,
  merchantLabel: string,
): ColumnDef<PayoutTransaction>[] {
  const amount = (minor: number | null) => fromMinor(minor, currency);

  return [
    {
      id: "order",
      header: () => "Order",
      cell: ({ row }) => <PayoutOrderLink t={row.original} />,
    },
    {
      id: "paidAt",
      header: () => "Paid",
      cell: ({ row }) => {
        const method = channelLabel(row.original.channel);
        return (
          <div>
            <p className="text-sm">{paidAtLabel(row.original.paidAt)}</p>
            {method && (
              <p className="text-xs text-muted-foreground">{method}</p>
            )}
          </div>
        );
      },
    },
    {
      id: "amount",
      header: () => <Right>Customer paid</Right>,
      cell: ({ row }) => <Right>{amount(row.original.amountMinor)}</Right>,
    },
    {
      id: "fees",
      header: () => <Right>Fees</Right>,
      cell: ({ row }) => {
        const t = row.original;
        return (
          <Right>
            <p className="text-sm">{amount(totalFeesMinor(t))}</p>
            <p className="text-xs text-muted-foreground">
              Paystack {amount(t.paystackFeeMinor)} · SalesCenta{" "}
              {amount(t.platformFeeMinor)}
            </p>
          </Right>
        );
      },
    },
    {
      id: "merchant",
      header: () => <Right>{merchantLabel}</Right>,
      cell: ({ row }) => (
        <Right>
          <span className="font-semibold">
            {amount(row.original.merchantMinor)}
          </span>
        </Right>
      ),
    },
  ];
}

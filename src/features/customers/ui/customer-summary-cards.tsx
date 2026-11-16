"use client";

import Link from "next/link";
import { Badge } from "@/shared/ui/badge";
import { useFormatMoney } from "@/shared/utils/format-money";
import { channelColor } from "@/shared/config/channel-colors";
import {
  getInvoiceStatusLabel,
  getInvoiceStatusVariant,
  getOrderStatusLabel,
  getOrderStatusVariant,
  getPaymentStatusVariant,
} from "@/shared/lib/status-variants";
import { paymentMethodLabel } from "@/features/billing/payments/config/payment-method-label";
import { PaymentMethodIcon } from "@/features/billing/payments/ui/payment-method-icon";
import { ChannelBadge } from "@/features/orders/ui/order-channel-badge";
import { CHANNEL_OPTIONS_BY_VALUE } from "@/features/orders/config/channel-options";
import type { OrderChannel } from "@/features/orders/types/order.type";
import { stageColor, stageEdge } from "@/features/pipeline/config/stage-colors";
import { followUpState } from "@/features/pipeline/utils/follow-up-dates";
import type { CustomerSummary } from "../types/admin-customer.type";

const shortDate = (d: string | null | undefined) =>
  d
    ? new Date(d).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
      })
    : "—";

const humanize = (s: string) =>
  s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");

/** A card's heading row, as on the order page's cards. */
function CardHeading({
  title,
  count,
  action,
}: {
  title: string;
  count?: number;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
      <h2 className="text-sm font-semibold sm:text-base">
        {title}
        {count != null && (
          <span className="font-normal text-muted-foreground"> ({count})</span>
        )}
      </h2>
      {action}
    </div>
  );
}

/**
 * The open deal that needs attention first, in the top row beside Contact
 * and Money when there is one. Its edge is the deal's stage colour, as its
 * column on the board.
 */
export function CustomerNextStepCard({
  deal,
}: {
  deal: NonNullable<CustomerSummary["deal"]>;
}) {
  const { fromMinor } = useFormatMoney();
  // Worded as on the board: "2 days overdue", "Today", "Tomorrow".
  const fu = followUpState(deal.nextFollowUpAt);

  return (
    <section
      aria-label="Next step"
      className={`flex flex-col rounded-lg border bg-card ${stageEdge(stageColor(deal.stageType, deal.openRank))}`}
    >
      <CardHeading title="Next step" />
      <div className="flex flex-1 flex-col gap-1 px-4 py-3">
        <p className="text-sm text-muted-foreground">
          {fu ? (
            <span
              className={
                fu.kind === "overdue"
                  ? "font-semibold text-destructive"
                  : undefined
              }
            >
              Follow up: {fu.label}
            </span>
          ) : (
            "No follow-up set"
          )}
        </p>
        <p className="font-semibold">{deal.title}</p>
        <p className="text-sm text-muted-foreground">
          {deal.stageName} · {fromMinor(deal.valueMinor, deal.currency)}
        </p>
        <div className="mt-auto pt-3">
          <Link
            href={`/sales/pipeline/${deal.id}`}
            className="text-sm font-medium text-[var(--primary)] hover:underline"
          >
            Open deal
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Their latest orders, each with its channel and status. */
export function CustomerOrdersCard({
  orders,
  customerId,
}: {
  orders: NonNullable<CustomerSummary["orders"]>;
  customerId: string;
}) {
  const { fromMinor } = useFormatMoney();

  return (
    <section aria-label="Orders" className="rounded-lg border bg-card">
      <CardHeading
        title="Orders"
        count={orders.count}
        action={
          orders.count > orders.recent.length ? (
            <Link
              href={`/sales/orders?customer=${customerId}`}
              className="text-sm font-medium text-[var(--primary)] hover:underline"
            >
              View all
            </Link>
          ) : null
        }
      />
      {orders.recent.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">
          No orders yet.
        </p>
      ) : (
        <ul className="divide-y">
          {orders.recent.map((o) => (
            <li
              key={o.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm"
            >
              <Link
                href={`/sales/orders/${o.id}`}
                className="font-medium text-[var(--primary)] hover:underline"
              >
                {o.orderNumber}
              </Link>
              <span className="text-muted-foreground">
                {shortDate(o.createdAt)}
              </span>
              <ChannelBadge channel={o.channel as OrderChannel} />
              <span className="ml-auto tabular-nums">
                {fromMinor(o.totalMinor, o.currency)}
              </span>
              <Badge variant={getOrderStatusVariant(o.status)}>
                {getOrderStatusLabel(o.status)}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * What's still owed, then their latest payments, each with its method's
 * mark (payment-method-tone.ts).
 */
export function CustomerBillingCard({
  invoices,
  payments,
}: {
  invoices: CustomerSummary["invoices"];
  payments: CustomerSummary["payments"];
}) {
  const { fromMinor } = useFormatMoney();
  const open = invoices?.open ?? [];
  const recent = payments?.recent ?? [];
  if (!invoices && !payments) return null;

  return (
    <section
      aria-label="Invoices and payments"
      className="rounded-lg border bg-card"
    >
      <CardHeading title="Invoices and payments" />
      {open.length === 0 && recent.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">
          Nothing owed and no payments yet.
        </p>
      ) : (
        <ul className="divide-y">
          {open.map((i) => (
            <li
              key={i.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm"
            >
              <Link
                href={`/sales/invoices/${i.id}`}
                className="font-medium text-[var(--primary)] hover:underline"
              >
                {i.number ?? "Invoice"}
              </Link>
              {i.orderNumber && (
                <span className="text-muted-foreground">
                  for {i.orderNumber}
                </span>
              )}
              <Badge
                variant={getInvoiceStatusVariant(i.status)}
                className="ml-auto"
              >
                {getInvoiceStatusLabel(i.status)}
              </Badge>
              <span className="tabular-nums">
                <span className="font-medium">
                  {fromMinor(i.balanceMinor, i.currency)}
                </span>{" "}
                <span className="text-muted-foreground">due</span>
              </span>
            </li>
          ))}
          {recent.map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm"
            >
              <span className="inline-flex items-center gap-2">
                <PaymentMethodIcon method={p.method} />
                {p.method === "gateway" && p.provider
                  ? humanize(p.provider)
                  : paymentMethodLabel(p.method)}
              </span>
              <span className="text-muted-foreground">
                {shortDate(p.createdAt)}
                {p.orderNumber ? ` · ${p.orderNumber}` : ""}
              </span>
              {p.status !== "succeeded" && (
                <Badge variant={getPaymentStatusVariant(p.status)}>
                  {humanize(p.status)}
                </Badge>
              )}
              <span className="ml-auto font-medium tabular-nums">
                {fromMinor(p.amountMinor, p.currency)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Where they buy, as a bar in each channel's colour. A till sale and a
 * walk-in order are both Walk-in to a merchant, so they're one row.
 */
export function CustomerChannelsCard({
  channels,
}: {
  channels: NonNullable<CustomerSummary["orders"]>["channels"];
}) {
  const merged = new Map<string, { label: string; count: number }>();
  for (const c of channels) {
    const key = c.channel === "manual" ? "pos" : c.channel;
    const label =
      CHANNEL_OPTIONS_BY_VALUE[key]?.label ?? humanize(String(c.channel));
    const prev = merged.get(key);
    merged.set(key, { label, count: (prev?.count ?? 0) + c.count });
  }
  const rows = [...merged.entries()]
    .map(([channel, v]) => ({ channel, ...v }))
    .sort((a, b) => b.count - a.count);
  const total = rows.reduce((n, r) => n + r.count, 0);
  if (!total) return null;

  return (
    <section aria-label="Where they buy" className="rounded-lg border bg-card">
      <CardHeading title="Where they buy" />
      <div className="space-y-3 px-4 py-3">
        <div
          aria-hidden
          className="flex h-2 overflow-hidden rounded-full bg-muted"
        >
          {rows.map((r) => (
            <span
              key={r.channel}
              style={{
                width: `${(r.count / total) * 100}%`,
                backgroundColor: channelColor(r.channel),
              }}
            />
          ))}
        </div>
        <ul className="space-y-1.5 text-sm">
          {rows.map((r) => (
            <li key={r.channel} className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <span
                  aria-hidden
                  className="size-2 rounded-full"
                  style={{ backgroundColor: channelColor(r.channel) }}
                />
                {r.label}
              </span>
              <span className="tabular-nums text-muted-foreground">
                {r.count} {r.count === 1 ? "order" : "orders"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** What they buy most, by how many, with what it came to. */
export function CustomerTopProductsCard({
  products,
  currency,
}: {
  products: NonNullable<CustomerSummary["orders"]>["topProducts"];
  currency: string | null;
}) {
  const { fromMinor } = useFormatMoney();
  if (!products.length) return null;

  return (
    <section aria-label="Buys most" className="rounded-lg border bg-card">
      <CardHeading title="Buys most" />
      <ul className="divide-y text-sm">
        {products.map((p) => (
          <li
            key={p.productId ?? p.name}
            className="flex items-center justify-between gap-3 px-4 py-2.5"
          >
            {p.productId ? (
              <Link
                href={`/products/${p.productId}`}
                className="min-w-0 truncate hover:underline"
              >
                {p.name}
              </Link>
            ) : (
              <span className="min-w-0 truncate">{p.name}</span>
            )}
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {p.quantity} · {fromMinor(p.revenueMinor, currency ?? undefined)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

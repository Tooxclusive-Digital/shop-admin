"use client";

import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { TONES } from "../config/activity-colors";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { DealDetail } from "../types/pipeline.type";
import { formatShortDay, lagosDayOf } from "../utils/follow-up-dates";
import { SectionHeading } from "./deal-details";

/** International digits for wa.me: 0803… becomes 234803…. */
export function whatsappNumber(phone: string | null | undefined) {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0") && digits.length === 11)
    return `234${digits.slice(1)}`;
  if (digits.length === 10) return `234${digits}`;
  return digits;
}

/** "+2348035550142" reads as "0803 555 0142"; anything else as stored. */
export function displayPhone(phone: string | null | undefined) {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  const local =
    digits.startsWith("234") && digits.length === 13
      ? `0${digits.slice(3)}`
      : digits.length === 11 && digits.startsWith("0")
        ? digits
        : null;
  if (!local) return phone;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}

const ORDER_STATUS: Record<string, string> = {
  paid: "Paid",
  fulfilled: "Paid",
  awaiting_dispatch: "Paid",
  partially_refunded: "Part refunded",
  refunded: "Refunded",
  pending_payment: "Awaiting payment",
  lay_buy: "Lay-buy",
};

type Props = {
  detail: DealDetail;
  /** WhatsApp or a call opened, so the page can offer to log it after. */
  onReachOut: (how: "whatsapp" | "call") => void;
};

/**
 * Who the deal is with, and what they've already bought — the part a
 * CRM on its own can't see.
 */
export function CustomerPanel({ detail, onReachOut }: Props) {
  const { wholeFromMinor } = useFormatMoney();
  const { customer, customerStats: stats } = detail;
  if (!customer) return null;

  const wa = whatsappNumber(customer.phone);
  const contact = [
    customer.companyName,
    displayPhone(customer.phone),
    customer.email,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section id="customer" aria-labelledby="d-customer">
      <SectionHeading id="d-customer">Customer</SectionHeading>
      <Link
        href={`/customers/${customer.id}`}
        className="text-[15px] font-semibold hover:underline"
      >
        {customer.displayName}
      </Link>
      {contact && (
        <div className="mt-0.5 text-[13.5px] text-muted-foreground">
          {contact}
        </div>
      )}

      {customer.phone && (
        <div className="mt-3 flex gap-2">
          {wa && (
            <a
              href={`https://wa.me/${wa}`}
              target="_blank"
              rel="noreferrer"
              onClick={() => onReachOut("whatsapp")}
              className={cn(
                "inline-flex h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border text-[13px] font-semibold transition-colors",
                TONES.whatsapp.hover,
              )}
            >
              <MessageCircle
                className={cn("size-[15px]", TONES.whatsapp.icon)}
                aria-hidden
              />
              WhatsApp
            </a>
          )}
          <a
            href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`}
            onClick={() => onReachOut("call")}
            className={cn(
              "inline-flex h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border text-[13px] font-semibold transition-colors",
              TONES.call.hover,
            )}
          >
            <Phone className={cn("size-[15px]", TONES.call.icon)} aria-hidden />
            Call
          </a>
        </div>
      )}

      <div className="mt-4 flex">
        <div className="pr-[18px]">
          <div className="text-[12.5px] text-muted-foreground">Spent</div>
          <div className="text-base font-semibold tabular-nums">
            {wholeFromMinor(stats.spentMinor, stats.currency)}
          </div>
        </div>
        <div className="border-l px-[18px]">
          <div className="text-[12.5px] text-muted-foreground">Orders</div>
          <div className="text-base font-semibold tabular-nums">
            {stats.ordersCount}
          </div>
        </div>
        <div className="border-l px-[18px]">
          <div className="text-[12.5px] text-muted-foreground">Unpaid</div>
          <div
            className={
              stats.unpaidMinor > 0
                ? "text-base font-semibold text-amber-700 tabular-nums dark:text-amber-400"
                : "text-base font-semibold tabular-nums"
            }
          >
            {wholeFromMinor(stats.unpaidMinor, stats.currency)}
          </div>
        </div>
      </div>

      {(stats.openInvoices.length > 0 || stats.recentOrders.length > 0) && (
        <ul className="mt-3.5 border-b">
          {stats.openInvoices.map((inv) => (
            <li
              key={inv.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 border-t py-[9px]"
            >
              <Link
                href={`/sales/invoices/${inv.id}`}
                className="text-[13.5px] font-semibold hover:underline"
              >
                {inv.number ?? "Invoice"}
              </Link>
              <span className="text-[13.5px] tabular-nums">
                {wholeFromMinor(inv.totalMinor, stats.currency)}
              </span>
              <span className="text-[12.5px] text-muted-foreground">
                {inv.issuedAt
                  ? `Issued ${formatShortDay(lagosDayOf(inv.issuedAt))}`
                  : "Not issued"}
              </span>
              <span className="text-right text-[12.5px] text-amber-700 dark:text-amber-400">
                {wholeFromMinor(inv.balanceMinor, stats.currency)} unpaid
              </span>
            </li>
          ))}
          {stats.recentOrders.map((o) => (
            <li
              key={o.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 border-t py-[9px]"
            >
              <Link
                href={`/sales/orders/${o.id}`}
                className="text-[13.5px] font-semibold hover:underline"
              >
                {o.orderNumber}
              </Link>
              <span className="text-[13.5px] tabular-nums">
                {wholeFromMinor(o.totalMinor, stats.currency)}
              </span>
              <span className="text-[12.5px] text-muted-foreground">
                {formatShortDay(lagosDayOf(o.createdAt))}
              </span>
              <span className="text-right text-[12.5px] text-muted-foreground">
                {ORDER_STATUS[o.status] ?? o.status.replace(/_/g, " ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

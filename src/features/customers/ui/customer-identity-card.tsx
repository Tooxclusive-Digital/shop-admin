"use client";

import { Mail, Phone } from "lucide-react";

import { Badge } from "@/shared/ui/badge";
import { useFormatMoney } from "@/shared/utils/format-money";
import { StoreCreditStat } from "../store-credit/store-credit-stat";
import type { CustomerDetail } from "../types/admin-customer.type";
import { customerName } from "../lib/customer-name";

/** "12 Sep 2026, 14:30", or an em dash when there is nothing to show. */
function fmt(d?: string | Date | null) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

/** Initials for the avatar: the first letters of the name's first two words. */
function initials(name: string) {
  const words = name.split(/\s+/).filter((w) => /^[a-z0-9]/i.test(w));
  return (
    words
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?"
  );
}

/**
 * Who this customer is, and what they are worth.
 *
 * Modelled on the layout a merchant already knows from their accounting
 * software: identity at the top with the contact details beside it, and
 * the figures that matter set apart from the fields that are only
 * occasionally read.
 */
export function CustomerIdentityCard({
  customer,
}: {
  customer: CustomerDetail;
}) {
  const { money } = useFormatMoney();

  const name = customerName(customer);
  // Under the name only when it adds something.
  const company =
    customer.companyName?.trim() &&
    customer.companyName.trim().toLowerCase() !== name.toLowerCase()
      ? customer.companyName.trim()
      : null;
  const contactName = [customer.firstName, customer.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  const contact =
    contactName && contactName.toLowerCase() !== name.toLowerCase()
      ? contactName
      : null;

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="bg-linear-to-br from-primary/8 via-primary/4 to-background px-5 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-base font-semibold text-primary">
              {initials(name)}
            </span>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-xl font-bold tracking-tight">
                  {name}
                </h2>
                {customer.isActive ? (
                  <Badge variant="secondary" className="h-5 text-[11px]">
                    Active
                  </Badge>
                ) : (
                  <Badge variant="outline" className="h-5 text-[11px]">
                    Inactive
                  </Badge>
                )}
                {customer.marketingOptIn ? (
                  <Badge variant="outline" className="h-5 text-[11px]">
                    Subscribed
                  </Badge>
                ) : null}
              </div>

              {company || contact ? (
                <p className="text-sm text-muted-foreground">
                  {[company, contact ? `Contact: ${contact}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}

              {/* Contact details as links: an email address a merchant
                  cannot click is one they have to copy out by hand. */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {customer.email ? (
                  <a
                    href={`mailto:${customer.email}`}
                    className="inline-flex items-center gap-1.5 hover:text-foreground hover:underline"
                  >
                    <Mail className="size-3.5" />
                    {customer.email}
                  </a>
                ) : null}
                {customer.phone ? (
                  <a
                    href={`tel:${customer.phone}`}
                    className="inline-flex items-center gap-1.5 hover:text-foreground hover:underline"
                  >
                    <Phone className="size-3.5" />
                    {customer.phone}
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* What they are worth, then when they were last seen. */}
      <div className="grid grid-cols-2 gap-4 border-t px-5 py-4 sm:grid-cols-5">
        <Stat label="Orders" value={String(customer.orderCount ?? 0)} />
        <Stat
          label="Total spend"
          value={
            customer.totalSpendMinor
              ? money(Number(customer.totalSpendMinor) / 100)
              : money(0)
          }
        />
        <StoreCreditStat customerId={customer.id} />
        <Stat label="Customer since" value={fmt(customer.createdAt)} />
        <Stat label="Last login" value={fmt(customer.lastLogin)} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <p className="truncate text-sm font-semibold tabular-nums">{value}</p>
    </div>
  );
}

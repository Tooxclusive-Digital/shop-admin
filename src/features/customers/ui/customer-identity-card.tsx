"use client";

import { Mail, Phone } from "lucide-react";

import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { useFormatMoney } from "@/shared/utils/format-money";
import { FaEdit } from "react-icons/fa";
import type { CustomerDetail } from "../types/admin-customer.type";

/** "12 Sep 2026, 14:30", or an em dash when there is nothing to show. */
function fmt(d?: string | Date | null) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

/** Initials for the avatar, falling back to the email's first letter. */
function initials(c: CustomerDetail) {
  const parts = [c.firstName, c.lastName].filter(Boolean) as string[];
  if (parts.length) return parts.map((p) => p[0]!.toUpperCase()).join("");
  return (c.email?.[0] ?? "?").toUpperCase();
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
  canUpdate,
  onEdit,
}: {
  customer: CustomerDetail;
  canUpdate: boolean;
  onEdit: () => void;
}) {
  const { money } = useFormatMoney();

  const name =
    [customer.firstName, customer.lastName].filter(Boolean).join(" ").trim() ||
    customer.email;

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="bg-linear-to-br from-primary/8 via-primary/4 to-background px-5 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-base font-semibold text-primary">
              {initials(customer)}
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

              {/* Contact details as links: an email address a merchant
                  cannot click is one they have to copy out by hand. */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <a
                  href={`mailto:${customer.email}`}
                  className="inline-flex items-center gap-1.5 hover:text-foreground hover:underline"
                >
                  <Mail className="size-3.5" />
                  {customer.email}
                </a>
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

          {canUpdate ? (
            <Button variant="outline" size="sm" onClick={onEdit}>
              <FaEdit className="size-3.5" />
              Edit
            </Button>
          ) : null}
        </div>
      </div>

      {/* What they are worth, then when they were last seen. */}
      <div className="grid grid-cols-2 gap-4 border-t px-5 py-4 sm:grid-cols-4">
        <Stat label="Orders" value={String(customer.orderCount ?? 0)} />
        <Stat
          label="Total spend"
          value={
            customer.totalSpendMinor
              ? money(Number(customer.totalSpendMinor) / 100)
              : money(0)
          }
        />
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

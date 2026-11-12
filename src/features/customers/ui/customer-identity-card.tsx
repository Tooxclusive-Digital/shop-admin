"use client";

import {
  Building2,
  CalendarDays,
  Clock,
  Coins,
  Mail,
  Phone,
  ShoppingBag,
  UserRound,
  Wallet,
} from "lucide-react";

import { Badge } from "@/shared/ui/badge";
import PageHeader from "@/shared/ui/page-header";
import { Fact, FactList } from "@/shared/ui/fact-list";
import { useFormatMoney } from "@/shared/utils/format-money";
import { StoreCreditStat } from "../store-credit/store-credit-stat";
import type { CustomerDetail } from "../types/admin-customer.type";
import { customerName } from "../lib/customer-name";

function toDate(d?: string | Date | null) {
  if (!d) return null;
  const date = typeof d === "string" ? new Date(d) : d;
  return isNaN(date.getTime()) ? null : date;
}

/**
 * Who this customer is, and what they are worth: the name and status as
 * the page's title, then their facts in the summary card the order and
 * transfer pages use (icon, label above value).
 */
export function CustomerIdentityCard({
  customer,
}: {
  customer: CustomerDetail;
}) {
  const { money } = useFormatMoney();

  const name = customerName(customer);
  // Only when it adds something beside the name.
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

  const since = toDate(customer.createdAt);
  const lastLogin = toDate(customer.lastLogin);

  return (
    <div>
      <PageHeader
        title={name}
        titleAddon={
          <span className="inline-flex items-center gap-1.5">
            {customer.isActive ? (
              <Badge variant="secondary">Active</Badge>
            ) : (
              <Badge variant="outline">Inactive</Badge>
            )}
            {customer.marketingOptIn ? (
              <Badge variant="outline">Subscribed</Badge>
            ) : null}
          </span>
        }
      />

      <section className="rounded-lg border bg-card">
        <FactList stacked className="px-4 py-3 lg:grid-cols-3">
          {company && (
            <Fact icon={Building2} label="Company">
              {company}
            </Fact>
          )}
          {contact && (
            <Fact icon={UserRound} label="Contact">
              {contact}
            </Fact>
          )}
          {/* As links: an address a merchant can't click is one they copy
              out by hand. */}
          <Fact icon={Mail} label="Email">
            {customer.email ? (
              <a href={`mailto:${customer.email}`} className="hover:underline">
                {customer.email}
              </a>
            ) : (
              "—"
            )}
          </Fact>
          <Fact icon={Phone} label="Phone">
            {customer.phone ? (
              <a href={`tel:${customer.phone}`} className="hover:underline">
                {customer.phone}
              </a>
            ) : (
              "—"
            )}
          </Fact>
          <Fact icon={ShoppingBag} label="Orders">
            <span className="tabular-nums">{customer.orderCount ?? 0}</span>
          </Fact>
          <Fact icon={Wallet} label="Total spend">
            <span className="tabular-nums">
              {money(Number(customer.totalSpendMinor ?? 0) / 100)}
            </span>
          </Fact>
          <Fact icon={Coins} label="Store credit">
            <StoreCreditStat customerId={customer.id} />
          </Fact>
          <Fact icon={CalendarDays} label="Customer since">
            {since ? since.toLocaleDateString() : "—"}
          </Fact>
          <Fact icon={Clock} label="Last login">
            {lastLogin ? lastLogin.toLocaleString() : "—"}
          </Fact>
        </FactList>
      </section>
    </div>
  );
}

"use client";

import {
  Building2,
  CalendarDays,
  Clock,
  Coins,
  FileWarning,
  Gift,
  Hash,
  Mail,
  Phone,
  Receipt,
  ShoppingBag,
  UserRound,
  Wallet,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useSession } from "next-auth/react";

import { Badge } from "@/shared/ui/badge";
import { EDGE } from "@/shared/config/section-edges";
import PageHeader from "@/shared/ui/page-header";
import { Fact, FactList } from "@/shared/ui/fact-list";
import { useFormatMoney } from "@/shared/utils/format-money";
import { StoreCreditStat } from "../store-credit/store-credit-stat";
import type {
  CustomerDetail,
  CustomerSummary,
} from "../types/admin-customer.type";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useGetCustomerBalance } from "@/features/loyalty/hooks/use-loyalty";
import { customerName } from "../lib/customer-name";

function toDate(d?: string | Date | null) {
  if (!d) return null;
  const date = typeof d === "string" ? new Date(d) : d;
  return isNaN(date.getTime()) ? null : date;
}

/** The customer's name and status, as the page's title, with its actions. */
export function CustomerPageTitle({
  customer,
  children,
}: {
  customer: CustomerDetail;
  /** The page's actions, on the right. */
  children?: React.ReactNode;
}) {
  return (
    <PageHeader
      title={customerName(customer)}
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
    >
      {children}
    </PageHeader>
  );
}

/**
 * Who they are and how to reach them: the first card of the page's top
 * row, so it carries the people edge. Edit opens the customer's details
 * in a sheet.
 */
export function CustomerContactCard({
  customer,
  lastOrderAt,
  onEdit,
}: {
  customer: CustomerDetail;
  lastOrderAt?: string | null;
  /** Left out for a role that can't change customers. */
  onEdit?: () => void;
}) {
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
  const lastOrder = toDate(lastOrderAt);

  return (
    <section
      aria-label="Contact"
      className={`rounded-lg border bg-card ${EDGE.people}`}
    >
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="text-sm font-semibold sm:text-base">Contact</h2>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="text-sm font-medium text-[var(--primary)] hover:underline"
          >
            Edit
          </button>
        )}
      </div>
      <FactList stacked className="px-4 py-3">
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
        {customer.taxId && (
          <Fact icon={Hash} label="Tax ID">
            {customer.taxId}
          </Fact>
        )}
        <Fact icon={CalendarDays} label="Customer since">
          {since ? since.toLocaleDateString() : "—"}
        </Fact>
        <Fact icon={ShoppingBag} label="Last order">
          {lastOrder
            ? formatDistanceToNow(lastOrder, { addSuffix: true })
            : "—"}
        </Fact>
        <Fact icon={Clock} label="Last login">
          {lastLogin ? lastLogin.toLocaleString() : "—"}
        </Fact>
      </FactList>
    </section>
  );
}

/**
 * What they've spent and what's outstanding: the top row's money card.
 * Orders and invoices come from the summary when the role can read them;
 * without orders, the customer record's own totals stand in, as before.
 */
export function CustomerMoneyCard({
  customer,
  summary,
}: {
  customer: CustomerDetail;
  summary: CustomerSummary | undefined;
}) {
  const { fromMinor } = useFormatMoney();
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  // Only with the loyalty plugin: otherwise the balance call fails and the
  // figure is left out.
  const loyalty = useGetCustomerBalance(customer.id, session ?? null, axios);

  const orders = summary?.orders;
  const invoices = summary?.invoices;
  const currency = orders?.currency ?? undefined;
  const spent = orders?.spentMinor ?? Number(customer.totalSpendMinor ?? 0);
  const count = orders?.count ?? customer.orderCount ?? 0;

  return (
    <section
      aria-label="Money"
      className={`rounded-lg border bg-card ${EDGE.money}`}
    >
      <div className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold sm:text-base">Money</h2>
      </div>
      <FactList stacked className="px-4 py-3">
        <Fact icon={Wallet} label="Spent">
          <span className="tabular-nums">{fromMinor(spent, currency)}</span>
        </Fact>
        <Fact icon={ShoppingBag} label="Orders">
          <span className="tabular-nums">{count}</span>
        </Fact>
        {orders && (
          <Fact icon={Receipt} label="Average order">
            <span className="tabular-nums">
              {orders.avgOrderMinor
                ? fromMinor(orders.avgOrderMinor, currency)
                : "—"}
            </span>
          </Fact>
        )}
        {invoices && (
          <Fact icon={FileWarning} label="Owes">
            {invoices.owesMinor > 0 ? (
              <span className="tabular-nums font-medium text-amber-700 dark:text-amber-400">
                {fromMinor(invoices.owesMinor, currency)}
                <span className="font-normal text-muted-foreground">
                  {" "}
                  · {invoices.openCount} unpaid{" "}
                  {invoices.openCount === 1 ? "invoice" : "invoices"}
                </span>
              </span>
            ) : (
              "Nothing"
            )}
          </Fact>
        )}
        <Fact icon={Coins} label="Store credit">
          <StoreCreditStat
            customerId={customer.id}
            storeId={customer.storeId}
          />
        </Fact>
        {loyalty.data && (
          <Fact icon={Gift} label="Loyalty points">
            <span className="tabular-nums">
              {loyalty.data.points.toLocaleString()}
              <span className="text-muted-foreground">
                {" "}
                ≈ {fromMinor(loyalty.data.valueMinor, currency)}
              </span>
            </span>
          </Fact>
        )}
      </FactList>
    </section>
  );
}

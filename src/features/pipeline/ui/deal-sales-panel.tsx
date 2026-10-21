"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, FileText, Package, Receipt } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { hasPermission } from "@/lib/auth/has-permission";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useCreateDealQuote } from "../hooks/use-pipeline";
import type { DealDetail } from "../types/pipeline.type";
import { formatDay, lagosDayOf } from "../utils/follow-up-dates";
import { AttachQuoteDialog } from "./attach-quote-dialog";

/** "partially_paid" → "Partially paid". */
const words = (status: string) => {
  const s = status.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/**
 * The deal's quotes, and the order and invoices they became: the part a
 * standalone CRM can't show. A quote started here, or one of the
 * customer's existing quotes added here, is linked to the deal, so
 * sending it, converting it and taking payment move the deal along.
 */
export function DealSalesPanel({ detail }: { detail: DealDetail }) {
  const router = useRouter();
  const { deal, sales, customer } = detail;
  const { wholeFromMinor } = useFormatMoney();
  const { permissions } = useAuthPermissions();
  // A deal has one quote: once it has one that isn't archived, changes
  // go on that quote, and neither button shows.
  const hasQuote = sales.quotes.some(
    (q) => !q.archivedAt && q.status !== "archived",
  );
  const canQuote =
    !hasQuote &&
    detail.can.update &&
    !deal.archivedAt &&
    hasPermission(permissions, ["quotes.create"]);
  // Adding an existing quote needs only to see quotes, not make one.
  const canAttach =
    !hasQuote &&
    detail.can.update &&
    !deal.archivedAt &&
    hasPermission(permissions, ["quotes.read"]);
  const create = useCreateDealQuote(deal.id);
  const [askEmail, setAskEmail] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const [email, setEmail] = useState("");

  const start = (customerEmail?: string) =>
    create.mutate(customerEmail ? { customerEmail } : {}, {
      onSuccess: ({ quoteId }) => {
        setAskEmail(false);
        toast.success("Quote started from the deal.");
        router.push(`/sales/rfqs/${quoteId}`);
      },
    });

  // Quotes go by email: ask for one when the customer has none on file.
  const newQuote = () => (customer?.email ? start() : setAskEmail(true));

  const rows = [
    ...sales.quotes.map((q) => ({
      key: `q-${q.id}`,
      href: `/sales/rfqs/${q.id}`,
      icon: <FileText />,
      label: q.quoteNumber ?? "Quote",
      note: q.archivedAt
        ? "Archived"
        : q.sentAt
          ? `Sent ${formatDay(lagosDayOf(q.sentAt))}`
          : words(q.status),
      amount: wholeFromMinor(q.totalMinor, q.currency ?? deal.currency),
    })),
    ...sales.orders.map((o) => ({
      key: `o-${o.id}`,
      href: `/sales/orders/${o.id}`,
      icon: <Package />,
      label: `Order ${o.orderNumber}`,
      note: words(o.status),
      amount: wholeFromMinor(o.totalMinor, o.currency),
    })),
    ...sales.invoices.map((i) => ({
      key: `i-${i.id}`,
      href: `/sales/invoices/${i.id}`,
      icon: <Receipt />,
      label: `Invoice ${i.number ?? ""}`.trim(),
      note:
        i.balanceMinor > 0 && i.status !== "draft" && i.status !== "void"
          ? `${wholeFromMinor(i.balanceMinor, i.currency)} due`
          : words(i.status),
      amount: wholeFromMinor(i.totalMinor, i.currency),
    })),
  ];

  return (
    <section aria-labelledby="deal-sales">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2
          id="deal-sales"
          className="text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase"
        >
          Quotes and orders
        </h2>
        {rows.length > 0 && (canAttach || canQuote) && (
          <span className="flex items-baseline gap-3">
            {canAttach && (
              <button
                type="button"
                onClick={() => setAttaching(true)}
                className="text-[13px] font-semibold text-primary hover:underline"
              >
                Add existing quote
              </button>
            )}
            {canQuote && (
              <button
                type="button"
                onClick={newQuote}
                disabled={create.isPending}
                className="text-[13px] font-semibold text-primary hover:underline"
              >
                New quote
              </button>
            )}
          </span>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-dashed px-4 py-3.5 text-sm text-muted-foreground">
          <span>
            No quote yet. One started or added here moves the deal along as
            it&apos;s sent, accepted and paid.
          </span>
          {(canAttach || canQuote) && (
            <span className="flex flex-wrap items-center gap-2">
              {canAttach && (
                <Button variant="clean" onClick={() => setAttaching(true)}>
                  Add existing quote
                </Button>
              )}
              {canQuote && (
                <Button
                  variant="outline"
                  onClick={newQuote}
                  isLoading={create.isPending}
                >
                  <FileText />
                  New quote
                </Button>
              )}
            </span>
          )}
        </div>
      ) : (
        <ul className="divide-y rounded-[10px] border">
          {rows.map((r) => (
            <li key={r.key}>
              <Link
                href={r.href}
                className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted/50"
              >
                <span className="text-muted-foreground [&_svg]:size-4">
                  {r.icon}
                </span>
                {/* Two lines: the side column is too narrow for one. */}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {r.label}
                  </span>
                  <span className="block truncate text-[12.5px] text-muted-foreground">
                    {r.note}
                  </span>
                </span>
                <span className="tabular-nums">{r.amount}</span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {canAttach && (
        <AttachQuoteDialog
          dealId={deal.id}
          customerName={customer?.displayName ?? "This customer"}
          open={attaching}
          onOpenChange={setAttaching}
        />
      )}

      <Dialog open={askEmail} onOpenChange={setAskEmail}>
        <DialogContent className="max-w-[420px] bg-background">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (email.trim()) start(email.trim());
            }}
          >
            <DialogHeader>
              <DialogTitle>Customer&apos;s email</DialogTitle>
              <DialogDescription>
                Quotes go by email, and{" "}
                {customer?.displayName ?? "this customer"} has none on file yet.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-4 flex flex-col gap-1.5">
              <Label htmlFor="quote-email">Email</Label>
              <Input
                id="quote-email"
                type="email"
                autoFocus
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </div>
            <DialogFooter className="mt-5">
              <Button
                type="button"
                variant="clean"
                onClick={() => setAskEmail(false)}
              >
                Cancel
              </Button>
              <Button type="submit" isLoading={create.isPending}>
                Start quote
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}

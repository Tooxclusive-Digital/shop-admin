"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Button } from "@/shared/ui/button";
import { H4 } from "@/shared/ui/typography";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { paymentMethodLabel } from "@/features/billing/payments/config/payment-method-label";
import { cn } from "@/lib/utils";
import { useCustomerPermissions } from "../hooks/use-customer-permissions";
import {
  useStoreCredit,
  type StoreCreditEntry,
} from "./use-store-credit";
import { AdjustStoreCreditModal } from "./adjust-store-credit-modal";

/** What a history row says happened, with its order where it has one. */
function describe(e: StoreCreditEntry) {
  const order = e.orderNumber ? `order ${e.orderNumber}` : "an order";
  switch (e.kind) {
    case "return":
      return `Return on ${order}`;
    case "dropped_item":
      return `Item dropped from ${order}`;
    case "order_reduced":
      return `${order.charAt(0).toUpperCase()}${order.slice(1)} reduced below what was paid`;
    case "overpaid":
      return `Paid more than was owed on ${order}`;
    case "money_received":
      return `Money received${e.paymentMethod ? ` by ${paymentMethodLabel(e.paymentMethod).toLowerCase()}` : ""}`;
    case "manual":
      return e.amountMinor >= 0 ? "Added by hand" : "Taken away by hand";
    case "spent":
      return `Spent on ${order}`;
    case "spend_reversed":
      return `Payment undone on ${order}`;
    case "expired":
      return "Expired";
  }
}

/**
 * The customer's store credit: what they hold, every change behind it,
 * and, for owners and managers, adding or taking away credit by hand.
 */
export function CustomerStoreCreditSection({
  customerId,
}: {
  customerId: string;
}) {
  const { permissions } = useAuthPermissions();
  const { canAdjustCredit } = useCustomerPermissions(permissions);
  const { fromMinor } = useFormatMoney();
  const { data, isLoading, isError } = useStoreCredit(customerId);
  const [open, setOpen] = useState(false);

  if (isError) return null;

  const balance = data?.balanceMinor ?? 0;
  const currency = data?.currency;
  const entries = data?.entries ?? [];

  return (
    <div className="space-y-4">
      <section className="flex flex-row items-start justify-between gap-4">
        <div>
          <H4 className="text-lg">Store credit</H4>
          <div className="mt-1 text-2xl font-semibold tabular-nums">
            {isLoading ? "—" : fromMinor(balance, currency)}
          </div>
        </div>
        {canAdjustCredit && (
          <Button variant="outline" onClick={() => setOpen(true)}>
            Adjust credit
          </Button>
        )}
      </section>

      {!isLoading && entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No store credit yet. It&apos;s added when a return or overpayment is
          kept as credit, and spent as a way to pay.
        </p>
      ) : (
        <ul className="divide-y border-y text-sm">
          {entries.map((e) => (
            <li key={e.id} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0 space-y-0.5">
                <div className="font-medium">
                  {e.orderId && e.orderNumber ? (
                    <Link
                      href={`/sales/orders/${e.orderId}`}
                      className="hover:underline"
                    >
                      {describe(e)}
                    </Link>
                  ) : (
                    describe(e)
                  )}
                </div>
                {e.note && e.kind !== "overpaid" && (
                  <div className="text-muted-foreground wrap-break-word">
                    {e.note}
                  </div>
                )}
                <div className="text-xs text-muted-foreground">
                  {format(new Date(e.createdAt), "d MMM yyyy, HH:mm")}
                  {e.createdByName ? ` · ${e.createdByName}` : ""}
                </div>
              </div>
              <div
                className={cn(
                  "shrink-0 font-medium tabular-nums",
                  e.amountMinor < 0 && "text-muted-foreground",
                )}
              >
                {e.amountMinor > 0 ? "+" : "−"}
                {fromMinor(Math.abs(e.amountMinor), e.currency)}
              </div>
            </li>
          ))}
        </ul>
      )}

      {canAdjustCredit && (
        <AdjustStoreCreditModal
          open={open}
          onClose={() => setOpen(false)}
          customerId={customerId}
          balanceMinor={balance}
          currency={currency}
        />
      )}
    </div>
  );
}

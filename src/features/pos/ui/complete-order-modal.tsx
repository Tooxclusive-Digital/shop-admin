"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { useFormatMoney } from "@/shared/utils/format-money";
import { cn } from "@/lib/utils";
import {
  PiBankFill,
  PiCashRegisterFill,
  PiCreditCardFill,
  PiWalletFill,
  PiWarningCircleFill,
} from "react-icons/pi";
import type { POSPaymentMethod } from "../types/pos.type";

const PAYMENT_METHODS: {
  value: POSPaymentMethod;
  label: string;
  icon: typeof PiWalletFill;
}[] = [
  { value: "cash", label: "Cash", icon: PiWalletFill },
  { value: "pos_machine", label: "Card", icon: PiCreditCardFill },
  { value: "bank_transfer", label: "Transfer", icon: PiBankFill },
];

export type ConfirmOptions = { amountPaid?: number; holdStock?: boolean };

type Props = {
  open: boolean;
  onClose: () => void;
  currency?: string;
  total: number;
  paymentMethod: POSPaymentMethod;
  onPaymentMethodChange: (method: POSPaymentMethod) => void;
  onConfirm: (options?: ConfirmOptions) => void;
  isSubmitting: boolean;
  error: string | null;
  /** Payment First: money is optional (a deposit, all of it, or none)
   * and the cashier chooses whether to hold the stock. */
  fulfillmentModel?: "stock_first" | "payment_first";
  /** Where a hold would be, for the tick box's label. */
  locationName?: string | null;
};

/**
 * The actual payment step — deliberately stripped down to just what
 * taking payment needs (amount, method, pay), not a second copy of the
 * item breakdown ReviewOrderSheet already shows. Splitting the two
 * apart keeps this one fast to get through at the counter once the
 * cashier has already sanity-checked the order (or trusts it enough not
 * to).
 *
 * Payment First takes what the customer pays now (a deposit, the whole
 * total, or nothing, which sends the order to its invoice unpaid), and
 * asks whether to hold the stock here so it can't be sold elsewhere
 * before dispatch. Holding is the cashier's choice, never automatic.
 */
export function CompleteOrderModal({
  open,
  onClose,
  currency,
  total,
  paymentMethod,
  onPaymentMethodChange,
  onConfirm,
  isSubmitting,
  error,
  fulfillmentModel = "stock_first",
  locationName,
}: Props) {
  const { money } = useFormatMoney();
  const paymentFirst = fulfillmentModel === "payment_first";
  const [takePayment, setTakePayment] = useState(true);
  const [amount, setAmount] = useState("");
  const [holdStock, setHoldStock] = useState(false);

  // Each sale starts afresh: the whole total, nothing held. Reset while
  // rendering when the window opens, not in an effect.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTakePayment(true);
      setAmount(String(Math.round(total * 100) / 100));
      setHoldStock(false);
    }
  }

  const amountPaid = takePayment ? Number(amount) || 0 : 0;
  const amountError =
    paymentFirst && takePayment
      ? amountPaid <= 0
        ? "Enter the amount paid, or choose Pay later."
        : amountPaid > total + 0.001
          ? `That's more than the total of ${money(total, currency)}.`
          : null
      : null;
  const balance = Math.max(total - amountPaid, 0);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && !isSubmitting && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {paymentFirst ? "Confirm Order" : "Complete Order"}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center gap-1.5 py-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <PiCashRegisterFill size={20} />
          </div>
          <p className="text-sm text-muted-foreground">
            {paymentFirst ? "Order total" : "Amount to pay"}
          </p>
          <p className="text-3xl font-bold">{money(total, currency)}</p>
        </div>

        {paymentFirst && (
          <div className="grid grid-cols-2 gap-2">
            {[
              { value: true, label: "Take payment" },
              { value: false, label: "Pay later" },
            ].map((o) => (
              <button
                key={o.label}
                type="button"
                disabled={isSubmitting}
                onClick={() => setTakePayment(o.value)}
                className={cn(
                  "rounded-lg border p-2.5 text-sm font-medium transition-colors",
                  takePayment === o.value
                    ? "border-primary bg-primary/10 text-primary"
                    : "text-muted-foreground hover:border-primary/50",
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        )}

        {paymentFirst && takePayment && (
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Amount paid now</p>
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={isSubmitting}
            />
            {amountError ? (
              <p className="text-xs text-destructive">{amountError}</p>
            ) : balance > 0 ? (
              <p className="text-xs text-muted-foreground">
                Balance left on the invoice: {money(balance, currency)}
              </p>
            ) : null}
          </div>
        )}

        {paymentFirst && !takePayment && (
          <p className="text-sm text-muted-foreground">
            The order goes to its invoice unpaid.
          </p>
        )}

        {(!paymentFirst || takePayment) && (
          <div>
            <p className="mb-2 text-sm font-medium">Payment method</p>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((m) => {
                const active = paymentMethod === m.value;
                const Icon = m.icon;
                return (
                  <button
                    key={m.value}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => onPaymentMethodChange(m.value)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-lg border p-3 text-xs font-medium transition-colors",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "text-muted-foreground hover:border-primary/50",
                    )}
                  >
                    <Icon
                      size={22}
                      className={
                        active ? "text-primary" : "text-muted-foreground/70"
                      }
                    />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {paymentFirst && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-3">
            <Checkbox
              checked={holdStock}
              onCheckedChange={(v) => setHoldStock(v === true)}
              disabled={isSubmitting}
              className="mt-0.5"
            />
            <span className="space-y-0.5">
              <span className="block text-sm font-medium">
                Hold stock{locationName ? ` at ${locationName}` : ""}
              </span>
              <span className="block text-xs text-muted-foreground">
                So it can&apos;t be sold to anyone else before dispatch.
              </span>
            </span>
          </label>
        )}

        {error && (
          <p className="flex items-center gap-1.5 text-sm text-destructive">
            <PiWarningCircleFill size={16} /> {error}
          </p>
        )}

        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={() =>
            paymentFirst ? onConfirm({ amountPaid, holdStock }) : onConfirm()
          }
          disabled={isSubmitting || !!amountError}
          isLoading={isSubmitting}
        >
          {isSubmitting
            ? "Processing…"
            : !paymentFirst
              ? `Confirm Payment of ${money(total, currency)}`
              : amountPaid > 0
                ? `Take ${money(amountPaid, currency)} and confirm`
                : "Confirm order"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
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

type Props = {
  open: boolean;
  onClose: () => void;
  currency?: string;
  total: number;
  paymentMethod: POSPaymentMethod;
  onPaymentMethodChange: (method: POSPaymentMethod) => void;
  onConfirm: () => void;
  isSubmitting: boolean;
  error: string | null;
};

/**
 * The actual payment step — deliberately stripped down to just what
 * taking payment needs (amount, method, pay), not a second copy of the
 * item breakdown ReviewOrderSheet already shows. Splitting the two
 * apart keeps this one fast to get through at the counter once the
 * cashier has already sanity-checked the order (or trusts it enough not
 * to).
 *
 * Only ever opens for stock_first — payment_first has no payment to
 * take at the counter (see sales-transaction-client.tsx's trigger),
 * so this modal doesn't need to represent that case at all.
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
}: Props) {
  const { money } = useFormatMoney();

  return (
    <Dialog open={open} onOpenChange={(v) => !v && !isSubmitting && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Complete Order</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center gap-1.5 py-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <PiCashRegisterFill size={20} />
          </div>
          <p className="text-sm text-muted-foreground">Amount to pay</p>
          <p className="text-3xl font-bold">{money(total, currency)}</p>
        </div>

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
                    className={active ? "text-primary" : "text-muted-foreground/70"}
                  />
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <p className="flex items-center gap-1.5 text-sm text-destructive">
            <PiWarningCircleFill size={16} /> {error}
          </p>
        )}

        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={onConfirm}
          disabled={isSubmitting}
          isLoading={isSubmitting}
        >
          {isSubmitting
            ? "Processing…"
            : `Confirm Payment of ${money(total, currency)}`}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

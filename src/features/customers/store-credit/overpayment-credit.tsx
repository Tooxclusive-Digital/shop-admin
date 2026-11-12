"use client";

import { Checkbox } from "@/shared/ui/checkbox";
import { useFormatMoney } from "@/shared/utils/format-money";

/**
 * Shown under a payment's amount once it's more than is owed. With a
 * customer, the extra can be kept as their store credit (ticked to
 * confirm); without one there's nobody to hold it, so it says so.
 */
export function OverpaymentCredit({
  amount,
  remaining,
  currency,
  hasCustomer,
  checked,
  onCheckedChange,
}: {
  /** Major units. */
  amount: number;
  remaining: number;
  currency?: string | null;
  hasCustomer: boolean;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  const { money } = useFormatMoney();
  const extra = Math.round((amount - remaining) * 100) / 100;
  if (!(remaining >= 0) || !(extra > 0)) return null;

  if (!hasCustomer) {
    return (
      <p className="text-sm text-destructive">
        That&apos;s {money(extra, currency)} more than is owed. Add a customer
        to this order to keep the extra as their store credit.
      </p>
    );
  }

  return (
    <label className="flex items-start gap-2.5 text-sm">
      <Checkbox
        className="mt-0.5"
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(v === true)}
      />
      <span>
        That&apos;s {money(extra, currency)} more than is owed.{" "}
        <span className="font-medium">
          Keep {money(extra, currency)} as the customer&apos;s store credit
        </span>
        <span className="block text-muted-foreground">
          The payment is recorded at the full {money(amount, currency)}.
        </span>
      </span>
    </label>
  );
}

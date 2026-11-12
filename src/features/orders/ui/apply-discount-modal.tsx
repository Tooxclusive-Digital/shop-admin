"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";
import {
  DiscountAmountModal,
  DiscountValue,
} from "@/shared/ui/discount-amount-modal";
import { useState } from "react";
import { useApplyDiscount, useRemoveDiscount } from "../hooks/use-orders";
import { BelowPaidError } from "../lib/below-paid";
import { ConfirmOrderActionDialog } from "./confirm-order-action-dialog";
import { useFormatMoney } from "@/shared/utils/format-money";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  subtotal: string | number;
  currency?: string;
  currentDiscount?: string | number | null;
};

/**
 * Order-specific wrapper around the shared DiscountAmountModal — this is
 * the piece that knows about orderId and PATCHes an existing order via
 * useApplyDiscount/useRemoveDiscount. The POS till uses the same shared
 * modal directly with local (not-yet-submitted) state instead, since it
 * has no order to PATCH until checkout.
 */
export function ApplyDiscountSheet({
  open,
  onClose,
  orderId,
  currency,
  currentDiscount,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const applyDiscount = useApplyDiscount(session, axios);
  const removeDiscount = useRemoveDiscount(session, axios);
  const { money } = useFormatMoney();
  // A discount that would take a part-paid order below what's been paid:
  // asked again, keeping the difference as the customer's store credit.
  const [ask, setAsk] = useState<{
    discount: DiscountValue;
    error: BelowPaidError;
  } | null>(null);
  const [askError, setAskError] = useState<string | null>(null);

  const current: DiscountValue | null =
    Number(currentDiscount ?? 0) > 0
      ? { type: "flat", value: Number(currentDiscount) }
      : null;

  const handleSubmit = async (discount: DiscountValue) => {
    try {
      await applyDiscount.mutateAsync({ orderId, ...discount });
      toast.success("Discount applied");
    } catch (e) {
      if (!(e instanceof BelowPaidError)) throw e;
      setAskError(null);
      setAsk({ discount, error: e });
    }
  };

  const handleRemove = async () => {
    await removeDiscount.mutateAsync(orderId);
    toast.success("Discount removed");
  };

  return (
    <>
      <DiscountAmountModal
        open={open}
        onClose={onClose}
        currency={currency}
        currentDiscount={current}
        onSubmit={handleSubmit}
        onRemove={handleRemove}
        isSubmitting={applyDiscount.isPending}
        isRemoving={removeDiscount.isPending}
      />

      <ConfirmOrderActionDialog
        open={!!ask}
        onOpenChange={(o) => {
          if (!o && !applyDiscount.isPending) setAsk(null);
        }}
        title="Keep the difference as store credit?"
        description={
          ask
            ? `That discount takes the order to ${money(ask.error.totalMinor / 100, currency)}, below the ${money(ask.error.paidMinor / 100, currency)} already paid. The ${money(ask.error.extraMinor / 100, currency)} difference goes on the customer's store credit to spend next time.`
            : ""
        }
        confirmLabel="Keep as store credit"
        isLoading={applyDiscount.isPending}
        error={askError}
        onConfirm={async () => {
          if (!ask) return;
          try {
            await applyDiscount.mutateAsync({
              orderId,
              ...ask.discount,
              keepExtraAsCredit: true,
            });
            toast.success(
              `Discount applied; ${money(ask.error.extraMinor / 100, currency)} kept as store credit`,
            );
            setAsk(null);
            onClose();
          } catch (e) {
            setAskError((e as Error).message ?? "Couldn't apply the discount.");
          }
        }}
      />
    </>
  );
}

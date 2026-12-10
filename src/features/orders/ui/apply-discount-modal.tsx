"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  DiscountAmountModal,
  DiscountValue,
} from "@/shared/ui/discount-amount-modal";
import { useApplyDiscount, useRemoveDiscount } from "../hooks/use-orders";
import { usePaidEditAsk } from "../hooks/use-paid-edit-ask";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  subtotal: string | number;
  currency?: string;
  currentDiscount?: string | number | null;
  hasCustomer: boolean;
};

/**
 * Order-specific wrapper around the shared DiscountAmountModal — this is
 * the piece that knows about orderId and PATCHes an existing order via
 * useApplyDiscount/useRemoveDiscount. The POS till uses the same shared
 * modal directly with local (not-yet-submitted) state instead, since it
 * has no order to PATCH until checkout.
 *
 * On a paid (or part-paid) order, a discount that takes it below what's
 * been paid keeps the difference as the customer's store credit, and
 * removing one leaves the order owing the difference; both are asked.
 */
export function ApplyDiscountSheet({
  open,
  onClose,
  orderId,
  currency,
  currentDiscount,
  hasCustomer,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const applyDiscount = useApplyDiscount(session, axios);
  const removeDiscount = useRemoveDiscount(session, axios);
  const paidEdit = usePaidEditAsk({ currency, hasCustomer });

  const current: DiscountValue | null =
    Number(currentDiscount ?? 0) > 0
      ? { type: "flat", value: Number(currentDiscount) }
      : null;

  const handleSubmit = async (discount: DiscountValue) => {
    await paidEdit.attempt(
      (flags) => applyDiscount.mutateAsync({ orderId, ...discount, ...flags }),
      { subject: "That discount", done: "Discount applied" },
    );
  };

  const handleRemove = async () => {
    await paidEdit.attempt(
      (flags) => removeDiscount.mutateAsync({ orderId, ...flags }),
      { subject: "Removing the discount", done: "Discount removed" },
    );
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
      {paidEdit.dialog}
    </>
  );
}

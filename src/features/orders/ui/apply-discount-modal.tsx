"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";
import {
  DiscountAmountModal,
  DiscountValue,
} from "@/shared/ui/discount-amount-modal";
import { useApplyDiscount, useRemoveDiscount } from "../hooks/use-orders";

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

  const current: DiscountValue | null =
    Number(currentDiscount ?? 0) > 0
      ? { type: "flat", value: Number(currentDiscount) }
      : null;

  const handleSubmit = async (discount: DiscountValue) => {
    await applyDiscount.mutateAsync({ orderId, ...discount });
    toast.success("Discount applied");
  };

  const handleRemove = async () => {
    await removeDiscount.mutateAsync(orderId);
    toast.success("Discount removed");
  };

  return (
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
  );
}

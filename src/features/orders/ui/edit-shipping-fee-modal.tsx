// features/orders/components/edit-shipping-fee-modal.tsx
"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { ShippingFeeModal } from "@/shared/ui/shipping-fee-modal";
import { useUpdateShippingFee } from "../hooks/use-update-order-customer-shipping";
import { usePaidEditAsk } from "../hooks/use-paid-edit-ask";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  currentShipping?: string | number | null;
  currency?: string;
  hasCustomer: boolean;
};

/**
 * Order-specific wrapper around the shared ShippingFeeModal — this is
 * the piece that knows about orderId and PATCHes an existing order via
 * useUpdateShippingFee. The POS till uses the same shared modal directly
 * with local (not-yet-submitted) state instead, folding the fee into the
 * single pos-checkout call rather than a follow-up PATCH.
 *
 * On a paid (or part-paid) order, a lower fee keeps the difference as the
 * customer's store credit and a higher one leaves the order owing it;
 * both are asked.
 */
export function EditShippingFeeModal({
  open,
  onClose,
  orderId,
  currentShipping,
  currency,
  hasCustomer,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const updateShipping = useUpdateShippingFee(session, axios);
  const paidEdit = usePaidEditAsk({ currency, hasCustomer });

  const handleSubmit = async (amount: number) => {
    await paidEdit.attempt(
      (flags) => updateShipping.mutateAsync({ orderId, amount, ...flags }),
      { subject: "That shipping fee", done: "Shipping fee updated" },
    );
  };

  return (
    <>
      <ShippingFeeModal
        open={open}
        onClose={onClose}
        currency={currency}
        currentShipping={
          currentShipping != null ? Number(currentShipping) : null
        }
        onSubmit={handleSubmit}
        isSubmitting={updateShipping.isPending}
      />
      {paidEdit.dialog}
    </>
  );
}

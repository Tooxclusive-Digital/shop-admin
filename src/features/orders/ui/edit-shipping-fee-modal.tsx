// features/orders/components/edit-shipping-fee-modal.tsx
"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";
import { ShippingFeeModal } from "@/shared/ui/shipping-fee-modal";
import { useUpdateShippingFee } from "../hooks/use-update-order-customer-shipping";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  currentShipping?: string | number | null;
  currency?: string;
};

/**
 * Order-specific wrapper around the shared ShippingFeeModal — this is
 * the piece that knows about orderId and PATCHes an existing order via
 * useUpdateShippingFee. The POS till uses the same shared modal directly
 * with local (not-yet-submitted) state instead, folding the fee into the
 * single pos-checkout call rather than a follow-up PATCH.
 */
export function EditShippingFeeModal({
  open,
  onClose,
  orderId,
  currentShipping,
  currency,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const updateShipping = useUpdateShippingFee(session, axios);

  const handleSubmit = async (amount: number) => {
    await updateShipping.mutateAsync({ orderId, amount });
    toast.success("Shipping fee updated");
  };

  return (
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
  );
}

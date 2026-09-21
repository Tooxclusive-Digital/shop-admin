// features/orders/components/edit-order-item-price-modal.tsx
"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";
import { EditPriceModal } from "@/shared/ui/edit-price-modal";
import { useUpdateOrderItem } from "../hooks/use-orders";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  itemId: string;
  itemName: string;
  currentUnitPrice: string | number;
  currency?: string;
};

/**
 * Order-specific wrapper around the shared EditPriceModal — this is the
 * piece that knows about orderId and PATCHes an existing order item via
 * useUpdateOrderItem. The POS till's cart uses the same shared modal
 * directly with local (not-yet-submitted) state instead, since it has
 * no order item to PATCH until checkout.
 */
export function EditOrderItemPriceSheet({
  open,
  onClose,
  orderId,
  itemId,
  itemName,
  currentUnitPrice,
  currency,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const updateItem = useUpdateOrderItem(session, axios);

  const handleSubmit = async (unitPrice: number) => {
    await updateItem.mutateAsync({ orderId, itemId, unitPrice });
    toast.success("Price updated");
  };

  return (
    <EditPriceModal
      open={open}
      onClose={onClose}
      itemName={itemName}
      currentUnitPrice={currentUnitPrice}
      currency={currency}
      onSubmit={handleSubmit}
      isSubmitting={updateItem.isPending}
    />
  );
}

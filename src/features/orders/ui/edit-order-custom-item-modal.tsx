"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";
import { CustomItemModal, CustomItemValue } from "@/shared/ui/custom-item-modal";
import {
  useAddOrderCustomItem,
  useUpdateOrderCustomItem,
} from "../hooks/use-orders";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  currency?: string;
  // When editing an existing custom line — omit to add a new one.
  editing?: {
    itemId: string;
    name: string;
    unitPrice: string | number;
    quantity: number;
  } | null;
};

/**
 * Order-specific wrapper around the shared CustomItemModal — this is the
 * piece that knows about orderId and POSTs/PATCHes an existing order via
 * useAddOrderCustomItem/useUpdateOrderCustomItem. The POS till uses the
 * same shared modal directly with local (not-yet-submitted) state
 * instead, since it has no order to post against until checkout.
 */
export function EditOrderCustomItemSheet({
  open,
  onClose,
  orderId,
  currency,
  editing,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const addItem = useAddOrderCustomItem(session, axios);
  const updateItem = useUpdateOrderCustomItem(session, axios);

  const isEditing = !!editing;
  const isPending = addItem.isPending || updateItem.isPending;

  const handleSubmit = async (item: CustomItemValue) => {
    if (isEditing) {
      await updateItem.mutateAsync({
        orderId,
        itemId: editing.itemId,
        name: item.name,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
      });
      toast.success("Custom item updated");
    } else {
      await addItem.mutateAsync({
        orderId,
        name: item.name,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
      });
      toast.success("Custom item added");
    }
  };

  return (
    <CustomItemModal
      open={open}
      onClose={onClose}
      currency={currency}
      editing={
        editing
          ? {
              name: editing.name,
              unitPrice: Number(editing.unitPrice),
              quantity: editing.quantity,
            }
          : null
      }
      onSubmit={handleSubmit}
      isSubmitting={isPending}
    />
  );
}

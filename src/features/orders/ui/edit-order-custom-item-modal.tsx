"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";
import {
  CustomItemModal,
  CustomItemValue,
} from "@/shared/ui/custom-item-modal";
import {
  useAddOrderCustomItem,
  useUpdateOrderCustomItem,
} from "../hooks/use-orders";
import { OrderWillOweError } from "../lib/below-paid";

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
  /** Adding to a paid order: the server says what it would then owe. This
   * asks (the sheet has closed by then) and runs `retry` if accepted. */
  onWillOwe?: (
    e: OrderWillOweError,
    name: string,
    retry: () => Promise<unknown>,
  ) => void;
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
  onWillOwe,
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
      const add = (acceptOwing?: boolean) =>
        addItem.mutateAsync({
          orderId,
          name: item.name,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          acceptOwing,
        });
      try {
        await add();
        toast.success("Custom item added");
      } catch (e) {
        if (e instanceof OrderWillOweError && onWillOwe) {
          onWillOwe(e, item.name, () => add(true));
          return;
        }
        throw e;
      }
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

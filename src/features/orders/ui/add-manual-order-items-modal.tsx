"use client";

import { useState } from "react";
import {
  VariantPickerSheet,
  PickedItem,
} from "@/shared/ui/variant-picker-sheet";
import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useFormatMoney } from "@/shared/utils/format-money";
import { ConfirmOrderActionDialog } from "./confirm-order-action-dialog";
import type { InventoryOverviewRow } from "../../inventory/core/types/inventory.type";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  currency?: string;
  rows: InventoryOverviewRow[];
  /** The order's origin: stock shown is what's there, not the store's
   * total across every location. */
  locationId?: string | null;
  locationName?: string | null;
  /** A paid order: it goes back to awaiting payment for what's added, so
   * that's asked first. */
  paid?: boolean;
};

type AddManualOrderItemPayload = {
  orderId: string;
  variantId: string;
  quantity: number;
};

export function AddManualOrderItemsSheet({
  open,
  onClose,
  orderId,
  currency,
  locationId,
  locationName,
  paid = false,
}: Props) {
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Picked for a paid order, waiting on the person to accept it'll owe.
  const [pending, setPending] = useState<PickedItem[] | null>(null);

  const addItem = useCreateMutation<AddManualOrderItemPayload>({
    // A paid order only grows once it's been accepted it will owe more.
    endpoint: paid
      ? "/api/orders/manual/items?acceptOwing=true"
      : "/api/orders/manual/items",
    successMessage: "Item(s) added",
    refetchKey: "orders",
    onSuccess: () => setIsSubmitting(false),
    onError: () => setIsSubmitting(false),
  });

  const add = async (items: PickedItem[]) => {
    setIsSubmitting(true);
    setError(null);
    for (const item of items) {
      await addItem(
        { orderId, variantId: item.variantId, quantity: item.quantity },
        setError,
      );
    }
    setIsSubmitting(false);
    setPending(null);
    onClose();
  };

  const handleSubmit = async (items: PickedItem[]) => {
    if (paid) {
      setPending(items);
      return;
    }
    await add(items);
  };

  const addedMajor = (pending ?? []).reduce(
    (sum, i) => sum + Number(i.unitPrice ?? 0) * i.quantity,
    0,
  );

  return (
    <>
      <VariantPickerSheet
        storeId={activeStoreId}
        locationId={locationId}
        open={open}
        onClose={onClose}
        title="Add items to order"
        description={
          [
            locationName ? `Stock at ${locationName}` : null,
            currency ? `Prices in ${currency}` : null,
          ]
            .filter(Boolean)
            .join(" · ") || undefined
        }
        requireStock={false}
        isSubmitting={isSubmitting}
        submitLabel="Add"
        error={error}
        onSubmit={handleSubmit}
      />
      <ConfirmOrderActionDialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open && !isSubmitting) setPending(null);
        }}
        title="Add to this paid order?"
        description={`These add ${money(addedMajor, currency)}. The order goes back to awaiting payment for what hasn't been paid, to take with Record Payment: store credit, cash or any other way.`}
        confirmLabel="Add to order"
        isLoading={isSubmitting}
        onConfirm={() => pending && add(pending)}
      />
    </>
  );
}

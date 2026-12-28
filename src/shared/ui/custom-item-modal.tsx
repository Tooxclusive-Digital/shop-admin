"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

export type CustomItemValue = {
  name: string;
  unitPrice: number;
  quantity: number;
};

type Props = {
  open: boolean;
  onClose: () => void;
  currency?: string;
  editing?: CustomItemValue | null;
  /** False when it wasn't added after all (it asks something first). */
  onSubmit: (item: CustomItemValue) => Promise<void | false> | void;
  isSubmitting?: boolean;
  /** Say "Added" on the button before closing, where it went to the server.
   * A list still being filled in leaves it out: it closes at once. */
  showDone?: boolean;
  /** The add button's label; "Add to order" unless given. */
  submitLabel?: string;
};

/**
 * The reusable custom-item dialog itself — order-agnostic, so it works
 * both against an existing order (EditOrderCustomItemSheet wraps this
 * with the add/update-custom-item mutations) and against local,
 * not-yet-submitted state (the POS till, which folds customItems into
 * the single pos-checkout call instead of a follow-up POST). A modal,
 * not a sheet — this is a 3-field form, not content that needs a
 * scrollable side panel, matching DiscountAmountModal/ShippingFeeModal.
 */
export function CustomItemModal({
  open,
  onClose,
  currency,
  editing,
  onSubmit,
  isSubmitting,
  showDone,
  submitLabel = "Add to order",
}: Props) {
  const [name, setName] = useState(editing?.name ?? "");
  const [price, setPrice] = useState(
    editing ? String(editing.unitPrice ?? "") : "",
  );
  const [quantity, setQuantity] = useState(String(editing?.quantity ?? 1));
  const [error, setError] = useState<string | null>(null);

  const isEditing = !!editing;

  const saved = useDone();
  const handleClose = () => {
    saved.clear();
    setName("");
    setPrice("");
    setQuantity("1");
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Item name is required");
      return;
    }
    const priceNum = Number(price);
    if (!priceNum || priceNum <= 0) {
      setError("Enter a valid price");
      return;
    }
    const qtyNum = Math.trunc(Number(quantity));
    if (!qtyNum || qtyNum <= 0) {
      setError("Enter a valid quantity");
      return;
    }

    try {
      const done = await onSubmit({
        name: name.trim(),
        unitPrice: priceNum,
        quantity: qtyNum,
      });
      if (showDone && done !== false) saved.show(handleClose);
      else handleClose();
    } catch (e) {
      setError((e as Error).message ?? "Failed to save custom item");
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) handleClose();
      }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Custom Item" : "Add Custom Item"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Item name</Label>
            <Input
              value={name}
              disabled={isSubmitting}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Delivery fee"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label>Price ({currency ?? "NGN"})</Label>
            <Input
              type="number"
              min={0}
              value={price}
              disabled={isSubmitting}
              onChange={(e) => {
                setPrice(e.target.value);
                setError(null);
              }}
              placeholder="0"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Quantity</Label>
            <Input
              type="number"
              min={1}
              value={quantity}
              disabled={isSubmitting}
              onChange={(e) => {
                setQuantity(e.target.value);
                setError(null);
              }}
              placeholder="1"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            isLoading={isSubmitting}
            busyLabel={isEditing ? "Saving" : "Adding"}
            doneLabel={isEditing ? "Saved" : "Added"}
            isDone={saved.isDone}
            disabled={isSubmitting}
          >
            {isEditing ? "Save" : submitLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

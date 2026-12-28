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
import { useFormatMoney } from "@/shared/utils/format-money";

type Props = {
  open: boolean;
  onClose: () => void;
  itemName: string;
  currentUnitPrice: string | number;
  currency?: string;
  onSubmit: (unitPrice: number) => Promise<void> | void;
  isSubmitting?: boolean;
  /** Say "Saved" on the button before closing, where the save went to the
   * server. The till's cart leaves it out: it closes at once. */
  showDone?: boolean;
};

/**
 * The reusable edit-price dialog itself — order-agnostic, so it works
 * both against an existing order (EditOrderItemPriceSheet wraps this
 * with the update-order-item mutation) and against local, not-yet-
 * submitted state (the POS till's cart, which sends the override as
 * part of the single checkout call instead of a follow-up PATCH). A
 * modal, not a sheet — matches DiscountAmountModal/ShippingFeeModal/
 * CustomItemModal, a short form with no reason to take a side panel.
 */
export function EditPriceModal({
  open,
  onClose,
  itemName,
  currentUnitPrice,
  currency,
  onSubmit,
  isSubmitting,
  showDone,
}: Props) {
  const { money } = useFormatMoney();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const originalPrice = Number(currentUnitPrice ?? 0);
  const newPrice = Number(value);
  const hasChange =
    value !== "" && !isNaN(newPrice) && newPrice !== originalPrice;
  const saving = hasChange && newPrice < originalPrice;
  const savingAmount = saving ? originalPrice - newPrice : 0;

  const saved = useDone();
  const handleClose = () => {
    saved.clear();
    setValue("");
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    const num = Number(value);
    if (isNaN(num) || num < 0) {
      setError("Enter a valid price");
      return;
    }
    try {
      await onSubmit(num);
      if (showDone) saved.show(handleClose);
      else handleClose();
    } catch (e) {
      setError((e as Error).message ?? "Failed to update price");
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
          <DialogTitle>Edit Item Price</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="rounded-md bg-muted px-3 py-2 text-sm">
            <span className="text-muted-foreground">Item: </span>
            <span className="font-medium">{itemName}</span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Original price</span>
            <span className="font-medium">
              {money(originalPrice, currency)}
            </span>
          </div>

          <div className="space-y-1.5">
            <Label>New price ({currency ?? "NGN"})</Label>
            <Input
              type="number"
              min={0}
              value={value}
              disabled={isSubmitting}
              onChange={(e) => {
                setValue(e.target.value);
                setError(null);
              }}
              placeholder={`e.g. ${originalPrice}`}
            />
          </div>

          {hasChange && (
            <div className="space-y-1 rounded-md border px-3 py-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Was</span>
                <span className="text-muted-foreground line-through">
                  {money(originalPrice, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Now</span>
                <span
                  className={`font-medium ${saving ? "text-emerald-600" : "text-amber-600"}`}
                >
                  {money(newPrice, currency)}
                </span>
              </div>
              {saving && (
                <div className="mt-1 flex justify-between border-t pt-1">
                  <span className="text-muted-foreground">
                    Customer saves
                  </span>
                  <span className="font-medium text-emerald-600">
                    {money(savingAmount, currency)}
                  </span>
                </div>
              )}
            </div>
          )}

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
            busyLabel="Saving"
            doneLabel="Saved"
            isDone={saved.isDone}
            disabled={isSubmitting || !hasChange}
          >
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

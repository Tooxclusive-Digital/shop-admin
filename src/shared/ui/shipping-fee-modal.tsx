"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

type Props = {
  open: boolean;
  onClose: () => void;
  currency?: string;
  currentShipping?: number | null;
  onSubmit: (amount: number) => Promise<void> | void;
  isSubmitting?: boolean;
};

/**
 * The reusable shipping-fee dialog itself — orderId-agnostic, so it
 * works both against an existing order (EditShippingFeeModal wraps this
 * with the update-shipping-fee mutation) and against local,
 * not-yet-submitted state (the POS till, which folds shippingFee into
 * the single pos-checkout call instead of a follow-up PATCH).
 */
export function ShippingFeeModal({
  open,
  onClose,
  currency,
  currentShipping,
  onSubmit,
  isSubmitting,
}: Props) {
  const [value, setValue] = useState(
    currentShipping ? String(currentShipping) : "",
  );
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setValue("");
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    const num = Number(value);
    if (isNaN(num) || num < 0) {
      setError("Enter a valid shipping amount");
      return;
    }
    try {
      await onSubmit(num);
      handleClose();
    } catch (e) {
      setError((e as Error).message ?? "Failed to update shipping fee");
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
          <DialogTitle>Edit Shipping Fee</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {currentShipping != null && currentShipping > 0 && (
            <div className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
              Current shipping:{" "}
              <span className="font-medium text-foreground">
                {currency ?? "NGN"} {currentShipping.toLocaleString()}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>New amount ({currency ?? "NGN"})</Label>
            <Input
              type="number"
              min={0}
              value={value}
              disabled={isSubmitting}
              onChange={(e) => {
                setValue(e.target.value);
                setError(null);
              }}
              placeholder="e.g. 1500"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

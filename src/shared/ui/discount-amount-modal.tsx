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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

export type DiscountValue = { type: "flat" | "percent"; value: number };

type Props = {
  open: boolean;
  onClose: () => void;
  currency?: string;
  currentDiscount?: DiscountValue | null;
  onSubmit: (discount: DiscountValue) => Promise<void> | void;
  onRemove?: () => Promise<void> | void;
  isSubmitting?: boolean;
  isRemoving?: boolean;
};

/**
 * The reusable discount dialog itself — orderId-agnostic, so it works
 * both against an existing order (ApplyDiscountSheet wraps this with the
 * apply/remove-discount mutations) and against local, not-yet-submitted
 * state (the POS till, which has no order to PATCH until checkout).
 * A single source of truth for "what does applying a discount look
 * like" rather than two near-identical forms drifting apart.
 */
export function DiscountAmountModal({
  open,
  onClose,
  currency,
  currentDiscount,
  onSubmit,
  onRemove,
  isSubmitting,
  isRemoving,
}: Props) {
  const [type, setType] = useState<"flat" | "percent">(
    currentDiscount?.type ?? "percent",
  );
  const [value, setValue] = useState(
    currentDiscount ? String(currentDiscount.value) : "",
  );
  const [error, setError] = useState<string | null>(null);

  const hasDiscount = !!currentDiscount && currentDiscount.value > 0;
  const isBusy = !!isSubmitting || !!isRemoving;

  const handleClose = () => {
    setValue("");
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    const num = Number(value);
    if (!num || num <= 0) {
      setError("Enter a valid discount value");
      return;
    }
    if (type === "percent" && num > 100) {
      setError("Percentage cannot exceed 100");
      return;
    }
    try {
      await onSubmit({ type, value: num });
      handleClose();
    } catch (e) {
      setError((e as Error).message ?? "Failed to apply discount");
    }
  };

  const handleRemove = async () => {
    if (!onRemove) return;
    try {
      await onRemove();
      handleClose();
    } catch (e) {
      setError((e as Error).message ?? "Failed to remove discount");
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
            {hasDiscount ? "Update Discount" : "Apply Discount"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {hasDiscount && (
            <div className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
              Current discount:{" "}
              <span className="font-medium text-foreground">
                {currentDiscount.type === "percent"
                  ? `${currentDiscount.value}%`
                  : `${currency ?? "NGN"} ${currentDiscount.value.toLocaleString()}`}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Discount type</Label>
            <Select
              value={type}
              onValueChange={(v) => setType(v as "flat" | "percent")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="percent">Percentage (%)</SelectItem>
                <SelectItem value="flat">
                  Flat amount ({currency ?? "NGN"})
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{type === "percent" ? "Percentage" : "Amount"}</Label>
            <Input
              type="number"
              min={0}
              max={type === "percent" ? 100 : undefined}
              value={value}
              disabled={isBusy}
              onChange={(e) => {
                setValue(e.target.value);
                setError(null);
              }}
              placeholder={type === "percent" ? "e.g. 10" : "e.g. 5000"}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <div className="flex items-center gap-2">
          {hasDiscount && onRemove && (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={isBusy}
              onClick={handleRemove}
            >
              {isRemoving ? "Removing…" : "Remove discount"}
            </Button>
          )}
          <div className="ml-auto flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isBusy}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              isLoading={isSubmitting}
              disabled={isBusy}
            >
              Apply
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

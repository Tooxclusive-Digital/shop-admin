"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/shared/ui/sheet";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { formatMoneyNGN } from "@/shared/utils/format-to-naira";

type Props = {
  open: boolean;
  onClose: () => void;
  itemName: string;
  /**
   * Current unit price in MAJOR units (naira), or null if not yet quoted.
   * The DB column is named unit_price_minor but stores naira — verified
   * against production data.
   */
  currentUnitPrice: number | null;
  currency?: string;
  isSaving?: boolean;
  onSubmit: (unitPrice: number) => Promise<void> | void;
};

export function EditQuoteItemPriceSheet({
  open,
  onClose,
  itemName,
  currentUnitPrice,
  currency,
  isSaving,
  onSubmit,
}: Props) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const hasPrice = currentUnitPrice !== null;
  const original = currentUnitPrice ?? 0;

  // Input and storage are both in naira, so no unit conversion here.
  const parsed = Number(value);
  const hasChange =
    value !== "" && !Number.isNaN(parsed) && parsed !== original;
  const isDiscount = hasChange && hasPrice && parsed < original;
  const diff = isDiscount ? original - parsed : 0;

  const handleClose = () => {
    setValue("");
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    const major = Number(value);
    if (value === "" || Number.isNaN(major) || major < 0) {
      setError("Enter a valid price");
      return;
    }
    // The column is an integer, so reject kobo rather than have PG truncate.
    if (!Number.isInteger(major)) {
      setError("Enter a whole naira amount");
      return;
    }
    try {
      await onSubmit(major);
      handleClose();
    } catch (e) {
      setError((e as Error).message ?? "Failed to update price");
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        if (!v) handleClose();
      }}
    >
      <SheetContent className="flex h-full w-full flex-col gap-0 bg-white p-0 sm:max-w-[420px]">
        <SheetHeader className="shrink-0 border-b px-4 pt-6 pb-4">
          <SheetTitle>
            {hasPrice ? "Edit Unit Price" : "Set Unit Price"}
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1">
          <div className="space-y-4 px-4 py-4">
            <div className="rounded-md bg-muted px-3 py-2 text-sm">
              <span className="text-muted-foreground">Item: </span>
              <span className="font-medium">{itemName}</span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Current price</span>
              <span className="font-medium">
                {hasPrice
                  ? formatMoneyNGN(original, currency ?? "NGN")
                  : "Not quoted yet"}
              </span>
            </div>

            <div className="space-y-1.5">
              <Label>New price ({currency ?? "NGN"})</Label>
              <Input
                type="number"
                min={0}
                step="1"
                value={value}
                disabled={isSaving}
                onChange={(e) => {
                  setValue(e.target.value);
                  setError(null);
                }}
                placeholder={hasPrice ? String(original) : "e.g. 25000"}
              />
            </div>

            {hasChange && (
              <div className="space-y-1 rounded-md border px-3 py-2 text-sm">
                {hasPrice && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Was</span>
                    <span className="text-muted-foreground line-through">
                      {formatMoneyNGN(original, currency ?? "NGN")}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Now</span>
                  <span
                    className={`font-medium ${
                      isDiscount ? "text-emerald-600" : "text-amber-600"
                    }`}
                  >
                    {formatMoneyNGN(parsed, currency ?? "NGN")}
                  </span>
                </div>
                {isDiscount && (
                  <div className="mt-1 flex justify-between border-t pt-1">
                    <span className="text-muted-foreground">
                      Customer saves
                    </span>
                    <span className="font-medium text-emerald-600">
                      {formatMoneyNGN(diff, currency ?? "NGN")}
                    </span>
                  </div>
                )}
              </div>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        </ScrollArea>

        <SheetFooter className="shrink-0 flex-row justify-end gap-2 border-t px-4 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={!hasChange || isSaving}
          >
            {isSaving ? "Saving…" : "Save price"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

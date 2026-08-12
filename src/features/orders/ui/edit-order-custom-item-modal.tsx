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
import {
  useAddOrderCustomItem,
  useUpdateOrderCustomItem,
} from "../hooks/use-orders";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { toast } from "sonner";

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

  const [name, setName] = useState(editing?.name ?? "");
  const [price, setPrice] = useState(
    editing ? String(editing.unitPrice ?? "") : "",
  );
  const [quantity, setQuantity] = useState(String(editing?.quantity ?? 1));
  const [error, setError] = useState<string | null>(null);

  const isEditing = !!editing;
  const isPending = addItem.isPending || updateItem.isPending;

  const handleClose = () => {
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
      if (isEditing) {
        await updateItem.mutateAsync({
          orderId,
          itemId: editing.itemId,
          name: name.trim(),
          unitPrice: priceNum,
          quantity: qtyNum,
        });
        toast.success("Custom item updated");
      } else {
        await addItem.mutateAsync({
          orderId,
          name: name.trim(),
          unitPrice: priceNum,
          quantity: qtyNum,
        });
        toast.success("Custom item added");
      }
      handleClose();
    } catch (e) {
      setError((e as Error).message ?? "Failed to save custom item");
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        if (!v) handleClose();
      }}
    >
      <SheetContent className="flex flex-col h-full p-0 gap-0 w-full sm:max-w-[420px] bg-white">
        <SheetHeader className="px-4 pt-6 pb-4 border-b shrink-0">
          <SheetTitle>
            {isEditing ? "Edit Custom Item" : "Add Custom Item"}
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="px-4 py-4 space-y-4">
            <div className="space-y-1.5">
              <Label>Item name</Label>
              <Input
                value={name}
                disabled={isPending}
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
                disabled={isPending}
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
                disabled={isPending}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setError(null);
                }}
                placeholder="1"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        </ScrollArea>

        <SheetFooter className="px-4 py-4 border-t shrink-0 flex-row justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            isLoading={isPending}
            disabled={isPending}
          >
            {isEditing ? "Save" : "Add to order"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

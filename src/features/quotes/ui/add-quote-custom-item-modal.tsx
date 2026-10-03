"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { FormModal } from "@/shared/ui/form-modal";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { useAddQuoteCustomItem } from "../hooks/use-quotes";

type Props = {
  open: boolean;
  onClose: () => void;
  quoteId: string;
  currency?: string;
};

export function AddQuoteCustomItemModal({
  open,
  onClose,
  quoteId,
  currency,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const addCustomItem = useAddQuoteCustomItem(session, axios);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState<string | null>(null);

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
      await addCustomItem.mutateAsync({
        quoteId,
        name: name.trim(),
        unitPrice: priceNum,
        quantity: qtyNum,
      });
      handleClose();
    } catch (e) {
      setError((e as Error).message ?? "Failed to add custom item");
    }
  };

  return (
    <FormModal
      open={open}
      title="Add Custom Item"
      mode="create"
      onClose={handleClose}
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
      isSubmitting={addCustomItem.isPending}
      submitLabel="Add to quote"
      contentClassName="max-w-md"
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label>Item name</Label>
          <Input
            value={name}
            disabled={addCustomItem.isPending}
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
            disabled={addCustomItem.isPending}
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
            disabled={addCustomItem.isPending}
            onChange={(e) => {
              setQuantity(e.target.value);
              setError(null);
            }}
            placeholder="1"
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </FormModal>
  );
}

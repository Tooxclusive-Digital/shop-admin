"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useGetPickupLocations } from "@/features/fulfillment/pickup/hooks/use-pickup-locations";
import { useSetOrderDelivery } from "../hooks/use-update-order-customer-shipping";
import type { Order } from "../types/order.type";
import type { OrderDeliveryMethod } from "../lib/order-delivery";

const CHOICES: {
  value: OrderDeliveryMethod;
  title: string;
  description: string;
}[] = [
  {
    value: "shipping",
    title: "Delivery",
    description: "Sent to the customer's address.",
  },
  {
    value: "pickup",
    title: "Pickup",
    description: "Collected from one of your pickup locations.",
  },
  {
    value: "in_store",
    title: "In store",
    description: "Handed over at the sale.",
  },
];

type Props = {
  onClose: () => void;
  order: Pick<
    Order,
    | "id"
    | "storeId"
    | "currency"
    | "deliveryMethodType"
    | "shippingMethodLabel"
    | "pickupLocationId"
    | "shippingTotal"
  >;
  /** Paid, sent for dispatch or closed: the delivery fee can't change. */
  feeLocked: boolean;
};

/**
 * How the order reaches the customer. Mounted only while open, so it
 * always starts from the order as it is now.
 */
export function EditOrderDeliveryModal({ onClose, order, feeLocked }: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { money } = useFormatMoney();
  const setDelivery = useSetOrderDelivery(session, axios);
  const { data: pickupLocations = [], isLoading: pickupLoading } =
    useGetPickupLocations(session, axios, order.storeId);
  const activePickups = pickupLocations.filter((p) => p.isActive);

  const currentFee = Number(order.shippingTotal ?? 0);
  // Pickup and in-store orders carry no delivery fee, so a fee that can't
  // be removed rules them out.
  const keepsFee = feeLocked && currentFee > 0;

  const [type, setType] = useState<OrderDeliveryMethod>(
    order.deliveryMethodType ?? "shipping",
  );
  const [methodLabel, setMethodLabel] = useState(
    order.deliveryMethodType === "shipping"
      ? (order.shippingMethodLabel ?? "")
      : "",
  );
  const [fee, setFee] = useState(currentFee > 0 ? String(currentFee) : "");
  const [pickupLocationId, setPickupLocationId] = useState(
    order.pickupLocationId ?? "",
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    let feeValue: number | undefined;
    if (type === "shipping" && !feeLocked) {
      feeValue = fee.trim() === "" ? 0 : Number(fee);
      if (Number.isNaN(feeValue) || feeValue < 0) {
        setError("Enter a valid delivery fee");
        return;
      }
    }
    if (type === "pickup" && !pickupLocationId) {
      setError("Choose a pickup location");
      return;
    }

    try {
      await setDelivery.mutateAsync({
        orderId: order.id,
        type,
        methodLabel: type === "shipping" ? methodLabel.trim() || null : null,
        pickupLocationId: type === "pickup" ? pickupLocationId : null,
        fee: feeValue,
      });
      toast.success("Delivery updated");
      onClose();
    } catch (e) {
      setError((e as Error).message ?? "Failed to update delivery");
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Delivery</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <RadioGroup
            value={type}
            onValueChange={(v) => {
              setType(v as OrderDeliveryMethod);
              setError(null);
            }}
            className="grid gap-2"
          >
            {CHOICES.map((choice) => {
              const disabled = keepsFee && choice.value !== "shipping";
              return (
                <Label
                  key={choice.value}
                  htmlFor={`delivery-${choice.value}`}
                  className={cn(
                    "flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2.5 text-sm font-normal",
                    type === choice.value &&
                      "border-primary ring-1 ring-primary/30",
                    disabled && "cursor-not-allowed opacity-50",
                  )}
                >
                  <RadioGroupItem
                    value={choice.value}
                    id={`delivery-${choice.value}`}
                    disabled={disabled}
                    className="mt-0.5"
                  />
                  <span className="space-y-0.5 leading-snug">
                    <span className="block font-medium">{choice.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {choice.description}
                    </span>
                  </span>
                </Label>
              );
            })}
          </RadioGroup>

          {keepsFee && (
            <p className="text-xs text-muted-foreground">
              This order&apos;s {money(currentFee, order.currency)} delivery
              fee can&apos;t be removed now, so it stays a delivery.
            </p>
          )}

          {type === "shipping" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="delivery-method">Method (optional)</Label>
                <Input
                  id="delivery-method"
                  value={methodLabel}
                  maxLength={120}
                  onChange={(e) => setMethodLabel(e.target.value)}
                  placeholder="e.g. GIG Logistics, dispatch rider"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="delivery-fee">
                  Delivery fee ({order.currency ?? "NGN"})
                </Label>
                <Input
                  id="delivery-fee"
                  type="number"
                  min={0}
                  value={fee}
                  disabled={feeLocked}
                  onChange={(e) => {
                    setFee(e.target.value);
                    setError(null);
                  }}
                  placeholder="0"
                />
                {feeLocked && (
                  <p className="text-xs text-muted-foreground">
                    The fee can&apos;t change once the order is paid or sent
                    for dispatch.
                  </p>
                )}
              </div>
            </>
          )}

          {type === "pickup" && (
            <div className="space-y-1.5">
              <Label>Pickup location</Label>
              {!pickupLoading && activePickups.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  This store has no pickup locations yet.{" "}
                  <Link
                    href="/pickup-locations"
                    className="text-primary hover:underline"
                  >
                    Add one
                  </Link>
                </p>
              ) : (
                <Select
                  value={pickupLocationId}
                  onValueChange={(v) => {
                    setPickupLocationId(v);
                    setError(null);
                  }}
                  disabled={pickupLoading}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        pickupLoading ? "Loading…" : "Choose a location"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {activePickups.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={setDelivery.isPending}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={setDelivery.isPending}>
            {setDelivery.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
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
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useGetPickupLocations } from "@/features/fulfillment/pickup/hooks/use-pickup-locations";
import { useSetOrderDelivery } from "../hooks/use-update-order-customer-shipping";
import { usePaidEditAsk } from "../hooks/use-paid-edit-ask";
import type { Order } from "../types/order.type";
import type { OrderDeliveryMethod } from "../lib/order-delivery";
import { DeliveryMethodChoices } from "./delivery-method-choices";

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
  /** Sent for dispatch, closed, or a paid order that wasn't entered by
   * hand: the delivery fee can't change. */
  feeLocked: boolean;
  hasCustomer: boolean;
};

/**
 * How the order reaches the customer. Mounted only while open, so it
 * always starts from the order as it is now.
 *
 * On a paid (or part-paid) order, a fee change that moves the total past
 * what's been paid is asked first: lower keeps the difference as store
 * credit, higher leaves the order owing it. The form steps aside while
 * it's asked, and comes back as it was if the answer is no.
 */
export function EditOrderDeliveryModal({
  onClose,
  order,
  feeLocked,
  hasCustomer,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { money } = useFormatMoney();
  const setDelivery = useSetOrderDelivery(session, axios);
  const paidEdit = usePaidEditAsk({ currency: order.currency, hasCustomer });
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
      await paidEdit.attempt(
        (flags) =>
          setDelivery.mutateAsync({
            orderId: order.id,
            type,
            methodLabel:
              type === "shipping" ? methodLabel.trim() || null : null,
            pickupLocationId: type === "pickup" ? pickupLocationId : null,
            fee: feeValue,
            ...flags,
          }),
        {
          subject:
            type === "shipping"
              ? "That delivery fee"
              : "Dropping the delivery fee",
          done: "Delivery updated",
          after: onClose,
        },
      );
    } catch (e) {
      setError((e as Error).message ?? "Failed to update delivery");
    }
  };

  return (
    <>
      <Dialog
        open={!paidEdit.asking}
        onOpenChange={(v) => {
          if (!v) onClose();
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delivery</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <DeliveryMethodChoices
              value={type}
              onChange={(v) => {
                setType(v);
                setError(null);
              }}
              deliveryOnly={keepsFee}
            />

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
                      The fee can&apos;t change at this stage of the order.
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
                      href="/settings/shipping/pickup/new"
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
      {paidEdit.dialog}
    </>
  );
}

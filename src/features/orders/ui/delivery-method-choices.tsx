"use client";

import { Label } from "@/shared/ui/label";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { cn } from "@/lib/utils";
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
  value: OrderDeliveryMethod | null;
  onChange: (value: OrderDeliveryMethod) => void;
  /** A delivery fee that stays rules out Pickup and In store. */
  deliveryOnly?: boolean;
  /** Keeps the radio ids unique when two lists could be on a page. */
  idPrefix?: string;
};

/**
 * How an order reaches the customer: Delivery, Pickup or In store. Shared
 * by the order page's Delivery editor and converting a quote to an order.
 */
export function DeliveryMethodChoices({
  value,
  onChange,
  deliveryOnly = false,
  idPrefix = "delivery",
}: Props) {
  return (
    <RadioGroup
      value={value ?? ""}
      onValueChange={(v) => onChange(v as OrderDeliveryMethod)}
      className="grid gap-2"
    >
      {CHOICES.map((choice) => {
        const disabled = deliveryOnly && choice.value !== "shipping";
        const id = `${idPrefix}-${choice.value}`;
        return (
          <Label
            key={choice.value}
            htmlFor={id}
            className={cn(
              "flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2.5 text-sm font-normal",
              value === choice.value && "border-primary ring-1 ring-primary/30",
              disabled && "cursor-not-allowed opacity-50",
            )}
          >
            <RadioGroupItem
              value={choice.value}
              id={id}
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
  );
}

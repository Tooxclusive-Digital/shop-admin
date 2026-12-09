import { Car } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Order } from "../types/order.type";
import { describeDelivery } from "../lib/order-delivery";

/**
 * "Delivery · GIG Logistics", "Pickup · Lekki", "In store", or `empty`.
 * Shipping option names run long ("Ikotun / Ejigbo / Igando / Egbeda /
 * Iyana-Ipaja"), so `truncate` keeps it to one line, with the full text on
 * hover, for the table and the mobile row.
 *
 * `delivered`: the order's delivery has been handed over, so "Delivery"
 * reads "Delivered" with a car, in the Fulfilled badge's green.
 */
export function OrderDeliveryText({
  order,
  empty = "—",
  truncate = false,
  delivered = false,
  className,
}: {
  order: Pick<Order, "deliveryMethodType" | "shippingMethodLabel">;
  empty?: string;
  truncate?: boolean;
  delivered?: boolean;
  className?: string;
}) {
  const delivery = describeDelivery(order);
  if (!delivery) {
    return (
      <span className={cn("text-muted-foreground", className)}>{empty}</span>
    );
  }

  const showDelivered = delivered && order.deliveryMethodType === "shipping";
  const kind = showDelivered ? "Delivered" : delivery.kind;
  const full = delivery.detail ? `${kind} · ${delivery.detail}` : kind;

  return (
    <span
      className={cn(truncate && "block truncate", className)}
      title={truncate ? full : undefined}
    >
      {showDelivered ? (
        <span className="inline-flex items-center gap-1 align-bottom font-medium text-[#007a48] dark:text-[#4ade80]">
          <Car className="size-3.5 shrink-0" aria-hidden="true" />
          Delivered
        </span>
      ) : (
        delivery.kind
      )}
      {delivery.detail && (
        <span className="text-muted-foreground"> · {delivery.detail}</span>
      )}
    </span>
  );
}

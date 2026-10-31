import { cn } from "@/lib/utils";
import type { Order } from "../types/order.type";
import { describeDelivery } from "../lib/order-delivery";

/**
 * "Delivery · GIG Logistics", "Pickup · Lekki", "In store", or `empty`.
 * Shipping option names run long ("Ikotun / Ejigbo / Igando / Egbeda /
 * Iyana-Ipaja"), so `truncate` keeps it to one line, with the full text on
 * hover, for the table and the mobile row.
 */
export function OrderDeliveryText({
  order,
  empty = "—",
  truncate = false,
  className,
}: {
  order: Pick<Order, "deliveryMethodType" | "shippingMethodLabel">;
  empty?: string;
  truncate?: boolean;
  className?: string;
}) {
  const delivery = describeDelivery(order);
  if (!delivery) {
    return (
      <span className={cn("text-muted-foreground", className)}>{empty}</span>
    );
  }

  const full = delivery.detail
    ? `${delivery.kind} · ${delivery.detail}`
    : delivery.kind;

  return (
    <span
      className={cn(truncate && "block truncate", className)}
      title={truncate ? full : undefined}
    >
      {delivery.kind}
      {delivery.detail && (
        <span className="text-muted-foreground"> · {delivery.detail}</span>
      )}
    </span>
  );
}

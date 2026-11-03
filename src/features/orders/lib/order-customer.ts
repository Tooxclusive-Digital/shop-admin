import type { Order } from "../types/order.type";

/**
 * Who an order is for, for the orders list: the linked customer, else the
 * name on the order's shipping or billing address (a guest checkout), else
 * null.
 */
export function orderCustomerName(order: Order): string | null {
  if (order.customerName?.trim()) return order.customerName.trim();
  for (const addr of [order.shippingAddress, order.billingAddress]) {
    const name = [addr?.firstName, addr?.lastName]
      .filter((p) => typeof p === "string" && p.trim())
      .join(" ")
      .trim();
    if (name) return name;
  }
  return null;
}

"use client";

import { useRouter } from "next/navigation";
import {
  OrderAddressCard,
  customerContact,
  isSameAddress,
} from "./order-address-card";
import type { OrderAddress, OrderCustomer } from "../types/order.type";

/**
 * The shipping/billing address cards for orders that don't collect
 * either on the order itself — POS sales (see order-details-client.tsx:
 * "Counter sales don't collect a shipping/billing address on the order
 * itself"). The customer picked at the till may still have addresses on
 * file, so this renders the exact same two-card grid the regular
 * (non-POS) branch does — same OrderAddressCard component, same
 * "Shipping address"/"Billing address" titles — sourced from the
 * customer's default addresses, which come with the order (its
 * `customer`). One card when the two are the same. With none saved, the cards still show who the customer
 * is.
 *
 * Editing here has nowhere sensible to write to on the order itself
 * (there's no order.shippingAddress for a POS sale, unlike the
 * non-fulfilled branch's EditOrderCustomerShippingModal, which edits
 * exactly that) — so "Edit" instead takes the merchant to the
 * customer's own record, the actual source of this address.
 */
export function OrderCustomerCard({
  customer,
  canUpdate = false,
}: {
  customer: OrderCustomer;
  /** Same permission gate the rest of the order page's edit affordances
   * already use (canUpdate && !isLocked) — the Edit button here isn't
   * exempt from it just because it navigates away instead of opening a
   * modal. */
  canUpdate?: boolean;
}) {
  const router = useRouter();
  const goToCustomer = () => router.push(`/customers/${customer.id}`);

  const contact = customerContact(customer);
  // A saved address has its own name and phone; the customer's email
  // goes with it.
  const withEmail = (a: OrderAddress | null | undefined) =>
    a
      ? {
          firstName: a.firstName ?? undefined,
          lastName: a.lastName ?? undefined,
          email: customer.email ?? undefined,
          phone: a.phone ?? undefined,
          address1: a.address1 ?? undefined,
          address2: a.address2 ?? undefined,
          city: a.city ?? undefined,
          state: a.state ?? undefined,
          postalCode: a.postalCode ?? undefined,
          country: a.country ?? undefined,
        }
      : null;

  const sameAddress = isSameAddress(
    customer.defaultShippingAddress,
    customer.defaultBillingAddress,
  );

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1">
      <OrderAddressCard
        title="Shipping address"
        note={sameAddress ? "Billing address is the same" : undefined}
        address={withEmail(customer.defaultShippingAddress)}
        contact={contact}
        emptyText="No address on file."
        editable
        onEdit={goToCustomer}
        canUpdate={canUpdate}
      />
      {!sameAddress && (
        <OrderAddressCard
          title="Billing address"
          address={withEmail(customer.defaultBillingAddress)}
          contact={contact}
          emptyText="No address on file."
          editable
          onEdit={goToCustomer}
          canUpdate={canUpdate}
        />
      )}
    </div>
  );
}

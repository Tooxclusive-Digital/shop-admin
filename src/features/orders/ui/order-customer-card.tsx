"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAdminCustomerDetail } from "@/features/customers/hooks/use-admin-customers";
import { OrderAddressCard, customerContact } from "./order-address-card";
import type { CustomerAddress } from "@/features/customers/types/admin-customer.type";

/**
 * The shipping/billing address cards for orders that don't collect
 * either on the order itself — POS sales (see order-details-client.tsx:
 * "Counter sales don't collect a shipping/billing address on the order
 * itself"). The customer picked at the till may still have addresses on
 * file, so this renders the exact same two-card grid the regular
 * (non-POS) branch does — same OrderAddressCard component, same
 * "Shipping address"/"Billing address" titles — just sourced from the
 * customer record's saved addresses instead of order.shippingAddress/
 * order.billingAddress.
 *
 * Editing here has nowhere sensible to write to on the order itself
 * (there's no order.shippingAddress for a POS sale, unlike the
 * non-fulfilled branch's EditOrderCustomerShippingModal, which edits
 * exactly that) — so "Edit" instead takes the merchant to the
 * customer's own record, the actual source of this address.
 */
export function OrderCustomerCard({
  customerId,
  canUpdate = false,
}: {
  customerId: string;
  /** Same permission gate the rest of the order page's edit affordances
   * already use (canUpdate && !isLocked) — the Edit button here isn't
   * exempt from it just because it navigates away instead of opening a
   * modal. */
  canUpdate?: boolean;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: customer, isLoading } = useAdminCustomerDetail(
    customerId,
    session,
    axios,
  );

  const goToCustomer = () => router.push(`/customers/${customerId}`);

  const toAddress = (a: CustomerAddress | null | undefined) =>
    a
      ? {
          firstName: a.firstName ?? undefined,
          lastName: a.lastName ?? undefined,
          email: customer?.email ?? undefined,
          phone: a.phone ?? undefined,
          address1: a.line1 ?? undefined,
          address2: a.line2 ?? undefined,
          city: a.city ?? undefined,
          state: a.state ?? undefined,
          postalCode: a.postalCode ?? undefined,
          country: a.country ?? undefined,
        }
      : null;

  // With no saved address the cards still show who the customer is.
  const contact = customerContact(customer);

  const shipping = customer?.addresses?.find((a) => a.isDefaultShipping);
  const billing =
    customer?.addresses?.find((a) => a.isDefaultBilling) ?? shipping;

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1">
      <OrderAddressCard
        title="Shipping address"
        address={toAddress(shipping)}
        contact={contact}
        emptyText={isLoading ? "Loading…" : "No address on file."}
        editable
        onEdit={goToCustomer}
        canUpdate={canUpdate}
      />
      <OrderAddressCard
        title="Billing address"
        address={toAddress(billing)}
        contact={contact}
        emptyText={isLoading ? "Loading…" : "No address on file."}
        editable
        onEdit={goToCustomer}
        canUpdate={canUpdate}
      />
    </div>
  );
}

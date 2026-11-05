"use client";

import { H3 } from "@/shared/ui/typography";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import type { OrderCustomer } from "../types/order.type";

type AddressContact = {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
};

function text(v?: string | null) {
  const t = v?.trim();
  return t ? t : null;
}

function joinName(first?: string | null, last?: string | null) {
  return text(`${first ?? ""} ${last ?? ""}`);
}

/**
 * Who the order is for, at the top of the order page's right column.
 * Many orders have no shipping details (counter sales, invoices), so
 * the address cards alone don't say who the customer is.
 *
 * The order's customer (sent with the order) wins. Without one it falls
 * back to the contact on the order's address, and with neither the card
 * stays out of the way. The name links to the customer for people who
 * can read customers.
 */
export function OrderCustomerContactCard({
  customer,
  address,
  canReadCustomers,
}: {
  customer: OrderCustomer | null | undefined;
  address: AddressContact | null | undefined;
  canReadCustomers: boolean;
}) {
  const name =
    text(customer?.displayName) ??
    joinName(customer?.firstName, customer?.lastName) ??
    text(customer?.companyName) ??
    joinName(address?.firstName, address?.lastName);
  const email = text(customer?.email) ?? text(address?.email);
  const phone = text(customer?.phone) ?? text(address?.phone);
  const linkId = canReadCustomers && customer ? customer.id : null;
  // A customer saved with only an email (or nothing at all) still gets
  // a line to click.
  const primary = name ?? email ?? (linkId ? "View customer" : null);

  // Nobody to show (a walk-in sale with no contact): no card at all.
  if (!primary && !phone) return null;

  return (
    <div className="border rounded-lg p-2">
      <H3 className="text-base mb-2 px-4">Customer</H3>

      <div className="space-y-1 p-3">
        {primary && (
          <div className="text-sm font-medium wrap-break-word">
            <CustomerLink customerId={linkId}>{primary}</CustomerLink>
          </div>
        )}
        {name && email && (
          <div className="text-sm text-muted-foreground wrap-break-word">
            {email}
          </div>
        )}
        {phone && <div className="text-sm text-muted-foreground">{phone}</div>}
      </div>
    </div>
  );
}

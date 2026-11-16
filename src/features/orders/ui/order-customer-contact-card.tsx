"use client";

import { FaRegEdit } from "react-icons/fa";
import { EDGE } from "@/shared/config/section-edges";
import { PiUserPlus } from "react-icons/pi";
import { Button } from "@/shared/ui/button";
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
 * back to the contact on the order's address. The name links to the
 * customer for people who can read customers.
 *
 * `onEdit` adds or changes the customer, so a sale that forgot one can
 * still get one. Without it, an order with nobody to show has no card.
 */
export function OrderCustomerContactCard({
  customer,
  address,
  canReadCustomers,
  onEdit,
}: {
  customer: OrderCustomer | null | undefined;
  address: AddressContact | null | undefined;
  canReadCustomers: boolean;
  onEdit?: () => void;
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

  const nobody = !primary && !phone;
  if (nobody && !onEdit) return null;

  return (
    <div className={`border rounded-lg p-2 ${EDGE.people}`}>
      <div className="mb-2 flex items-center justify-between gap-4 px-4">
        <H3 className="text-base">Customer</H3>
        {onEdit && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-my-1 h-7 px-2"
            onClick={onEdit}
          >
            {customer ? (
              <>
                <FaRegEdit className="h-3.5 w-3.5" />
                Change
              </>
            ) : (
              <>
                <PiUserPlus className="h-3.5 w-3.5" />
                Add customer
              </>
            )}
          </Button>
        )}
      </div>

      <div className="space-y-1 p-3">
        {nobody && (
          <div className="text-sm text-muted-foreground">No customer</div>
        )}
        {primary && (
          <div className="text-sm font-medium wrap-break-word">
            <CustomerLink customerId={linkId} asLink>
              {primary}
            </CustomerLink>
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

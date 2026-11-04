"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { H3 } from "@/shared/ui/typography";
import { useAdminCustomerDetail } from "@/features/customers/hooks/use-admin-customers";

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
 * The customer record wins. Without one, or for someone who can't read
 * customers, it falls back to the contact on the order's address, and
 * with neither the card stays out of the way.
 */
export function OrderCustomerContactCard({
  customerId,
  address,
  canReadCustomers,
}: {
  customerId: string | null | undefined;
  address: AddressContact | null | undefined;
  canReadCustomers: boolean;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const lookupId = canReadCustomers && customerId ? customerId : null;
  const { data: customer, isLoading } = useAdminCustomerDetail(
    lookupId,
    session,
    axios,
  );

  const name =
    text(customer?.displayName) ??
    joinName(customer?.firstName, customer?.lastName) ??
    text(customer?.companyName) ??
    joinName(address?.firstName, address?.lastName);
  const email = text(customer?.email) ?? text(address?.email);
  const phone = text(customer?.phone) ?? text(address?.phone);
  const href = lookupId && customer ? `/customers/${lookupId}` : null;
  // A customer saved with only an email (or nothing at all) still gets
  // a line to click.
  const primary = name ?? email ?? (href ? "View customer" : null);
  const loading = !!lookupId && isLoading;

  // Nobody to show (a walk-in sale with no contact): no card at all.
  if (!loading && !primary && !phone) return null;

  return (
    <div className="border rounded-lg p-2">
      <H3 className="text-base mb-2 px-4">Customer</H3>

      <div className="space-y-1 p-3">
        {loading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : (
          <>
            {primary && (
              <div className="text-sm font-medium wrap-break-word">
                {href ? (
                  <Link href={href} className="hover:underline">
                    {primary}
                  </Link>
                ) : (
                  primary
                )}
              </div>
            )}
            {name && email && (
              <div className="text-sm text-muted-foreground wrap-break-word">
                {email}
              </div>
            )}
            {phone && (
              <div className="text-sm text-muted-foreground">{phone}</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

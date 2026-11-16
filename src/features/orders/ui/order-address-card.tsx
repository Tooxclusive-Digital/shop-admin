"use client";

import { H3 } from "@/shared/ui/typography";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { FaRegEdit } from "react-icons/fa";

type Address = {
  customerAddressId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address1?: string;
  address2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
};

function line(v?: string | null) {
  return v && v.trim().length ? v : null;
}

function fullName(a?: Address | null) {
  const fn = a?.firstName?.trim() ?? "";
  const ln = a?.lastName?.trim() ?? "";
  const name = `${fn} ${ln}`.trim();
  return name.length ? name : null;
}

function AddressBlock({
  a,
  noAddressText,
}: {
  a: Address;
  noAddressText: string;
}) {
  const name = fullName(a);
  const addr2 = line(a.address2);
  const parts = [
    line(a.address1),
    addr2,
    [line(a.city), line(a.state), line(a.postalCode)]
      .filter(Boolean)
      .join(", "),
    line(a.country),
  ].filter(Boolean);

  return (
    <div className="space-y-1">
      {name && <div className="text-sm font-medium">{name}</div>}
      {a.email && (
        <div className="text-sm text-muted-foreground">{a.email}</div>
      )}
      {a.phone && (
        <div className="text-sm text-muted-foreground">{a.phone}</div>
      )}
      {parts.length > 0 ? (
        <div className="pt-2 space-y-1">
          {parts.map((p, idx) => (
            <div key={idx} className="text-sm">
              {p}
            </div>
          ))}
        </div>
      ) : (
        <div className="pt-2 text-sm text-muted-foreground">
          {noAddressText}
        </div>
      )}
    </div>
  );
}

/** A customer record as an address card's contact: name, email, phone. */
export function customerContact(
  c:
    | {
        firstName?: string | null;
        lastName?: string | null;
        displayName?: string | null;
        companyName?: string | null;
        email?: string | null;
        phone?: string | null;
      }
    | null
    | undefined,
): Address | null {
  if (!c) return null;
  return {
    firstName: c.firstName ?? c.displayName ?? c.companyName ?? undefined,
    lastName: c.firstName ? (c.lastName ?? undefined) : undefined,
    email: c.email ?? undefined,
    phone: c.phone ?? undefined,
  };
}

function hasContact(a?: Address | null): a is Address {
  return !!(fullName(a) || line(a?.email) || line(a?.phone));
}

/** Compact like the Payments card beside it: a shadcn Card's padding
 * made even an empty address card tall. */
export function OrderAddressCard({
  title,
  address,
  contact,
  emptyText = "No address available.",
  editable = false,
  onEdit,
  canUpdate = false,
  className,
}: {
  title: string;
  address: Address | null | undefined;
  /** Who the order is for, shown when there's no address (in-store
   * sales usually have none), so the card still says who to contact. */
  contact?: Address | null;
  emptyText?: string;
  editable?: boolean;
  onEdit?: () => void;
  canUpdate?: boolean;
  /** E.g. its top edge, where it heads a page (a dispatch). */
  className?: string;
}) {
  return (
    <div className={cn("border rounded-lg p-4 space-y-3", className)}>
      <div className="flex items-center justify-between gap-4">
        <H3 className="text-base">{title}</H3>

        {editable && canUpdate ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-my-1 h-7 px-2"
            onClick={onEdit}
          >
            <FaRegEdit className="h-3.5 w-3.5" />
            Edit
          </Button>
        ) : null}
      </div>

      {address ? (
        <AddressBlock a={address} noAddressText={emptyText} />
      ) : hasContact(contact) ? (
        <AddressBlock a={contact} noAddressText={emptyText} />
      ) : (
        <div className="text-sm text-muted-foreground">{emptyText}</div>
      )}
    </div>
  );
}

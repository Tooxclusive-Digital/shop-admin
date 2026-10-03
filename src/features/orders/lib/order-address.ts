import type { CustomerAddress } from "@/features/customers/types/admin-customer.type";

// A saved customer address in the shape orders store (address1/address2, with
// the customer's email), the same as the order page writes when a customer is
// attached there. The order address card only reads these keys.
export function toOrderAddress(addr: CustomerAddress, email?: string | null) {
  return {
    customerAddressId: addr.id,
    label: addr.label,
    firstName: addr.firstName,
    lastName: addr.lastName,
    email: email ?? null,
    phone: addr.phone,
    address1: addr.line1,
    address2: addr.line2,
    city: addr.city,
    state: addr.state,
    postalCode: addr.postalCode,
    country: addr.country,
  };
}

import type {
  CustomerAddress,
  CustomerDetail,
} from "@/features/customers/types/admin-customer.type";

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

// A customer's default shipping (else first saved) and billing (else shipping)
// addresses, picked the way the order page picks them when attaching a customer.
export function customerOrderAddresses(
  customer: CustomerDetail | null | undefined,
) {
  const saved = customer?.addresses ?? [];
  const shipping = saved.find((a) => a.isDefaultShipping) ?? saved[0];
  const billing = saved.find((a) => a.isDefaultBilling) ?? shipping;

  return {
    shippingAddress: shipping
      ? toOrderAddress(shipping, customer?.email)
      : null,
    billingAddress: billing ? toOrderAddress(billing, customer?.email) : null,
  };
}

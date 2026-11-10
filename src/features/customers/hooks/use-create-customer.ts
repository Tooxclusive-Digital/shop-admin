// src/modules/customers/admin/hooks/use-create-customer.ts
"use client";

import { useCreateMutation } from "@/shared/hooks/use-create-mutation"; // adjust path
// or wherever your useCreateMutation lives

export type CreateCustomerAddressPayload = {
  label?: string;
  addressee?: string;
  companyName?: string;
  firstName?: string;
  lastName?: string;
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode?: string;
  country: string;
  phone?: string;
  isDefaultBilling?: boolean;
  isDefaultShipping?: boolean;
};

export type CreateCustomerPayload = {
  /** Optional: without one the customer gets no storefront login. */
  email?: string;
  /** Printed on invoices and quotes; the backend defaults it to the contact's name, else the email. */
  displayName?: string;
  companyName?: string;
  taxId?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  marketingOptIn?: boolean;
  storeId?: string | null;
  /** Written with the customer in one transaction when supplied. */
  address?: CreateCustomerAddressPayload;
};

export type CreatedCustomerResponse = {
  customer: {
    id: string;
    companyId: string;
    displayName: string | null;
    // The row returned by adminCreateCustomer selects billingEmail, not
    // email — matched here to the real backend shape (see
    // admin-customers.service.ts's adminCreateCustomer return).
    billingEmail: string | null;
    firstName: string | null;
    lastName: string | null;
  };
  /** Null when the customer has no email to invite. */
  inviteToken: string | null;
};

export function useCreateCustomer() {
  const endpoint = `/api/admin/customers/register`;

  const create = useCreateMutation<CreateCustomerPayload>({
    endpoint,
    successMessage: "Customer created",
    refetchKey: "admin customers",
  });

  return { createCustomer: create };
}

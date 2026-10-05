export type AdminCustomerRow = {
  id: string;
  entityType?: "customer" | "subscriber";
  storeId?: string | null;
  /** The name invoices and quotes print. */
  displayName?: string | null;
  companyName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  phone?: string | null;
  isVerified?: boolean | null;
  isActive?: boolean | null;
  marketingOptIn?: boolean | null;
  marketingStatus?: "subscribed" | "unsubscribed" | "pending" | null;
  createdAt: string;
  lastLogin?: string | null;
  orderCount?: number | null;
  totalSpendMinor?: number | null;
};

export type CustomerAddress = {
  id: string;
  label: string | null;
  firstName: string | null;
  lastName: string | null;
  line1: string | null;
  line2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  phone: string | null;
  isDefaultBilling: boolean | null;
  isDefaultShipping: boolean | null;
  addressee?: string | null;
  companyName?: string | null;
};

export type CreateAddressPayload = {
  label?: string;
  firstName?: string;
  lastName?: string;
  line1: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  phone?: string;
  isDefaultBilling?: boolean;
  isDefaultShipping?: boolean;
  addressee?: string;
  companyName?: string;
};

export type CustomerDetail = {
  id: string;
  /** The billing email, else the login email (see useAdminCustomerDetail). */
  email: string;
  /** The name printed on invoices and quotes. */
  displayName?: string | null;
  companyName?: string | null;
  taxId?: string | null;
  billingEmail?: string | null;
  loginEmail?: string | null;
  /** The contact person. */
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  marketingOptIn: boolean | null;
  isActive: boolean | null;
  createdAt?: string | Date | null;
  lastLogin?: string | Date | null;
  addresses?: CustomerAddress[];
  orderCount?: number | null;
  totalSpendMinor?: number | null;
};

export type UpdateCustomerPayload = {
  firstName?: string;
  lastName?: string;
  phone?: string;
  marketingOptIn?: boolean;
  isActive?: boolean;
};

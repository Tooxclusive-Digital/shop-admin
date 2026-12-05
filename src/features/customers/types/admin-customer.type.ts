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
  /** The customer's store. */
  storeId?: string | null;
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

/**
 * The customer page's summary (GET /api/admin/customers/:id/summary). Each
 * part is null for a role that can't read it elsewhere, and its card is
 * left out. Amounts in minor units.
 */
export type CustomerSummary = {
  orders: {
    count: number;
    spentMinor: number;
    avgOrderMinor: number;
    lastOrderAt: string | null;
    currency: string | null;
    recent: {
      id: string;
      orderNumber: string;
      channel: string;
      status: string;
      totalMinor: number;
      currency: string;
      createdAt: string;
    }[];
    channels: { channel: string; count: number; revenueMinor: number }[];
    topProducts: {
      productId: string | null;
      name: string;
      quantity: number;
      revenueMinor: number;
    }[];
  } | null;
  invoices: {
    openCount: number;
    owesMinor: number;
    open: {
      id: string;
      number: string | null;
      status: string;
      totalMinor: number;
      balanceMinor: number;
      currency: string;
      orderId: string | null;
      orderNumber: string | null;
      issuedAt: string | null;
    }[];
  } | null;
  payments: {
    recent: {
      id: string;
      method: string;
      status: string;
      amountMinor: number;
      currency: string;
      provider: string | null;
      createdAt: string;
      orderId: string | null;
      orderNumber: string | null;
    }[];
  } | null;
  /** Missing for a role without deals; null when none is open. */
  deal?: {
    id: string;
    title: string;
    valueMinor: number;
    currency: string;
    nextFollowUpAt: string | null;
    stageName: string;
    stageType: "open" | "on_hold" | "won" | "lost";
    openRank: number;
  } | null;
};

export type DiscountType = "percentage" | "fixed" | "free_shipping";
export type DiscountEligibility = "all" | "first_time_customer";

export type DiscountCode = {
  id: string;
  storeId: string;
  code: string;
  description?: string | null;

  type: DiscountType;
  value?: number | string | null;
  currency?: string;

  minimumPurchaseAmount?: number | string | null;
  maxDiscountAmount?: number | string | null;

  usageLimitTotal?: number | null;
  usageLimitPerCustomer: number;
  timesRedeemed: number;

  eligibility: DiscountEligibility;

  startsAt?: string | null;
  endsAt?: string | null;
  isActive: boolean;

  createdAt?: string;
  updatedAt?: string;
};

export type CreateDiscountCodeInput = {
  storeId: string;
  code: string;
  description?: string | null;
  type: DiscountType;
  value?: number;
  currency?: string;
  minimumPurchaseAmount?: number;
  maxDiscountAmount?: number;
  usageLimitTotal?: number;
  usageLimitPerCustomer?: number;
  eligibility?: DiscountEligibility;
  startsAt?: string;
  endsAt?: string;
  isActive?: boolean;
};

export type UpdateDiscountCodeInput = Partial<
  Omit<CreateDiscountCodeInput, "storeId">
>;

export type DiscountCodeRedemption = {
  id: string;
  discountCodeId: string;
  cartId?: string | null;
  orderId?: string | null;
  customerId?: string | null;
  guestToken?: string | null;
  discountAmount: number | string;
  status: "reserved" | "confirmed" | "released";
  redeemedAt: string;
};

/* eslint-disable @typescript-eslint/no-explicit-any */

export type ManualOrder = {
  id: string;
  companyId: string;
  orderNumber: string;
  status: "draft" | "pending_payment" | string;
  channel: "manual" | "pos" | string;
  currency: string;
  storeId?: string | null;
  customerId?: string | null;
  originInventoryLocationId: string;
  shippingAddress?: Record<string, any> | null;
  billingAddress?: Record<string, any> | null;
  subtotal: string;
  discountTotal: string;
  taxTotal: string;
  shippingTotal: string;
  total: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateManualOrderPayload = {
  storeId?: string | null;
  customerId?: string | null;
  currency: string;
  channel?: "manual" | "pos" | "whatsapp" | "instagram" | "facebook" | "tiktok" | "chowdeck" | "glovo" | "jumia" | "konga" | "amazon";
  originInventoryLocationId: string;
  shippingAddress?: Record<string, any> | null;
  billingAddress?: Record<string, any> | null;
};

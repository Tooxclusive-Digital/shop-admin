export type AbandonedCart = {
  id: string;
  storeId: string | null;
  storeName: string | null;
  customerId: string | null;
  customerEmail: string | null;
  customerFirstName: string | null;
  customerLastName: string | null;
  currency: string | null;
  total: string | number | null;
  abandonedAt: string | null;
  recoverySentAt: string | null;
  itemCount: number | null;
};

export type AbandonedCartDetail = AbandonedCart & {
  subtotal: string | number | null;
  recoveryTokenExpiresAt: string | null;
  items: {
    id: string;
    name: string;
    sku: string | null;
    quantity: number;
    unitPrice: string | number;
    lineTotal: string | number;
  }[];
};

export type ListAbandonedCartsParams = {
  limit: number;
  offset: number;
  storeId?: string | null;
};

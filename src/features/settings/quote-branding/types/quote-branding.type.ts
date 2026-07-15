export type QuoteBranding = {
  id: string;
  companyId: string;
  storeId: string | null;
  bannerUrl: string | null;
  altPaymentMethod: { label?: string; value?: string } | null;
  createdAt: string;
  updatedAt: string;
};

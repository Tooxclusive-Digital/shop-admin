export type QuoteBranding = {
  id: string;
  companyId: string;
  storeId: string | null;
  bannerUrl: string | null;
  altPaymentMethod: { label?: string; value?: string } | null;
  // Falls back to invoice branding's footer note when unset.
  footerNote: string | null;
  createdAt: string;
  updatedAt: string;
};

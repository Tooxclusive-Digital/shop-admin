export const storefrontConfigRoutes = {
  resolvedConfig: (storeId?: string) =>
    `/api/storefront-config/admin/stores/${storeId}/config?mode=draft`,

  publishedOverride: (storeId: string) =>
    `/api/storefront-config/admin/stores/${storeId}/override`,
  upsertOverride: (storeId: string) =>
    `/api/storefront-config/admin/stores/${storeId}/override`,

  publishDraft: (storeId: string) =>
    `/api/storefront-config/admin/stores/${storeId}/override/publish`,

  paused: (storeId: string) =>
    `/api/storefront-config/admin/stores/${storeId}/paused`,

  // ✅ NEW
  themeStatus: (storeId: string) =>
    `/api/storefront-config/admin/stores/${storeId}/theme-status`,

  previewToken: (storeId: string) =>
    `/api/storefront-config/admin/stores/${storeId}/preview-token`,

  listThemes: () =>
    `/api/storefront-config/admin/themes?activeOnly=true&galleryOnly=true`,

  getTheme: (themeId: string) => `/api/storefront-config/admin/themes/${themeId}`,
};

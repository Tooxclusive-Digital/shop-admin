export type ThemeGalleryItem = {
  id: string;
  name: string;
  description?: string;
  imageSrc: string; // local /public path (recommended) or remote if configured
  disabled?: boolean; // true => locked (premium)
  /** A finished shop wearing this theme. */
  demoUrl?: string;
};

/** Raw storefront_themes row, as returned by GET admin/themes. */
export type StorefrontThemeRow = {
  id: string;
  key: string;
  companyId: string | null;
  version: number;
  isActive: boolean;
  displayName: string | null;
  description: string | null;
  previewImageUrl: string | null;
  demoUrl?: string | null;
  isPremium: boolean;
  showInGallery: boolean;
};

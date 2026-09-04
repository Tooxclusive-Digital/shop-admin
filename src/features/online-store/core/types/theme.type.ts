export type ThemeGalleryItem = {
  id: string;
  name: string;
  description?: string;
  imageSrc: string; // local /public path (recommended) or remote if configured
  disabled?: boolean; // true => locked (see needsBookings for why)
  /** Locked because the theme is booking-led and this company doesn't
   * have bookings enabled — as opposed to locked for being premium. */
  needsBookings?: boolean;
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
  isPremium: boolean;
  showInGallery: boolean;
};

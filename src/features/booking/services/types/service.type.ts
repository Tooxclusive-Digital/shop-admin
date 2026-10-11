export type ServicePricingType = "flat" | "perPerson" | "fromPrice" | "custom";

export type Service = {
  id: string;
  categoryId: string | null;
  name: string;
  slug: string;
  description: string | null;
  featuresHtml: string | null;
  pricingType: ServicePricingType;
  priceMinor: number | null;
  currency: string;
  priceSuffix: string | null;
  depositPercent: number | null;
  durationMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  minLeadTimeHours: number;
  maxAdvanceDays: number;
  maxPartySize: number;
  imageId: string | null;
  imageUrl?: string | null;
  /** Every photo in order, the cover first. */
  images?: { id: string; url: string; alt: string | null }[];
  sortOrder: number;
  isActive: boolean;
  isBookableOnline: boolean;
};

export type CreateServicePayload = {
  storeId: string;
  categoryId?: string;
  name: string;
  slug?: string;
  description?: string;
  featuresHtml?: string;
  pricingType?: ServicePricingType;
  priceMinor?: number;
  priceSuffix?: string;
  depositPercent?: number;
  durationMinutes: number;
  bufferBeforeMinutes?: number;
  bufferAfterMinutes?: number;
  minLeadTimeHours?: number;
  maxAdvanceDays?: number;
  maxPartySize?: number;
  imageId?: string;
  /** Every photo in order; the first becomes the cover. */
  imageIds?: string[];
  sortOrder?: number;
  isActive?: boolean;
  isBookableOnline?: boolean;
};

export type UpdateServicePayload = Partial<Omit<CreateServicePayload, "storeId">>;

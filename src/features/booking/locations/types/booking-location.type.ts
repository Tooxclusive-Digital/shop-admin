export type BookingLocation = {
  id: string;
  companyId: string;
  storeId: string;
  name: string;
  addressLine: string | null;
  city: string | null;
  region: string | null;
  postalCode: string | null;
  country: string | null;
  directions: string | null;
  isDefault: boolean;
  isActive: boolean;
};

export type UpsertBookingLocationPayload = {
  name?: string;
  addressLine?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country?: string;
  directions?: string;
};

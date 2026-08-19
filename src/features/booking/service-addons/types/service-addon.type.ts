export type ServiceAddon = {
  id: string;
  name: string;
  description: string | null;
  priceMinor: number;
  currency: string;
  sortOrder: number;
  isActive: boolean;
  requiresText: boolean;
  textLabel: string | null;
};

export type CreateServiceAddonPayload = {
  storeId: string;
  name: string;
  description?: string;
  priceMinor: number;
  sortOrder?: number;
  isActive?: boolean;
  requiresText?: boolean;
  textLabel?: string;
};

export type UpdateServiceAddonPayload = Partial<
  Omit<CreateServiceAddonPayload, "storeId">
>;

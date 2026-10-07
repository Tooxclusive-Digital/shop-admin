// shared/store/types/store.type.ts

import { StoreFormValues } from "../schema/stores.schema";

export type Store = {
  id: string;
  companyId: string;
  name: string;
  slug: string;
  defaultCurrency: string;
  defaultLocale: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  supportedCurrencies: string[] | null;
  primaryDomain?: string | null;
  domains?: string[]; // includes primary + secondary domains
  storeEmail?: string | null;
  imageUrl?: string | null;
};

export type CreateStorePayload = {
  name: string;
  slug: string;
  defaultCurrency?: string;
  defaultLocale?: string;
  isActive?: boolean;
  base64Image?: string | null;
  coverImageAltText?: string | null;
  removeImage?: boolean;
  supportedCurrencies?: string[];
  storeEmail: string;
  /** Create only: the store's address, e.g. "mystore.salescenta.com". */
  domain?: string;
};

export type UpdateStorePayload = Partial<CreateStorePayload>;

export type StoreFormModalProps = {
  open: boolean;
  mode: "create" | "edit";
  store?: Store | null;
  onClose: () => void;
  onSubmit: (values: StoreFormValues) => Promise<void>;
};

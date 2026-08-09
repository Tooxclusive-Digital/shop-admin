// types/store-access.type.ts
export type AccessibleStore = {
  id: string;
  name: string;
  imageUrl?: string | null;
  defaultCurrency?: string | null;
};

// types/store-access.type.ts
export type AccessibleStore = {
  id: string;
  name: string;
  imageUrl?: string | null;
  defaultCurrency?: string | null;
  /** This store takes bookings: Bookings in the sidebar, booking themes. */
  bookingsEnabled?: boolean;
};

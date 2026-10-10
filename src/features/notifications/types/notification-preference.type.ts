export type NotificationCategory =
  "orders" | "dispatch" | "bookings" | "billing" | "news";

/** One row of "Your notifications": label and wording come from the API. */
export type NotificationPreference = {
  category: NotificationCategory;
  label: string;
  description: string;
  email: boolean;
  push: boolean;
};

/** Someone besides the store's own address who gets its emails. */
export type StoreEmailRecipient = {
  id: string;
  userId: string | null;
  email: string;
  firstName: string | null;
  lastName: string | null;
};

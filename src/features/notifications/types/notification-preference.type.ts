// Mirrors backend's notification-categories.ts; the rows come from the API.
export type NotificationCategory =
  | "orders"
  | "dispatch"
  | "deliveries"
  | "bookings"
  | "chats"
  | "follow_ups"
  | "billing"
  | "news";

/** One row of "Your notifications": label and wording come from the API. */
export type NotificationPreference = {
  category: NotificationCategory;
  label: string;
  description: string;
  /** Null where it never emails (Follow-ups): no Email switch. */
  email: boolean | null;
  /** Null where it never pushes (Chats): no Push switch. */
  push: boolean | null;
};

/** Someone besides the store's own address who gets its emails. */
export type StoreEmailRecipient = {
  id: string;
  userId: string | null;
  email: string;
  firstName: string | null;
  lastName: string | null;
};

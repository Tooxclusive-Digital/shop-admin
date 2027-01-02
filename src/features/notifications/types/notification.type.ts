// Mirrors backend's create-notification.type.ts NotificationType exactly.
export type NotificationType =
  | "new_order"
  | "dispatch_requested"
  | "payment_received"
  | "order_cancelled"
  | "low_stock"
  | "order_fulfilled"
  | "new_quote"
  | "new_booking_request"
  | "new_booking"
  | "booking_cancelled"
  | "deposit_received"
  | "stock_oversold"
  | "follow_ups_due"
  | "deals_needed_soon"
  | "added_to_deal"
  | "follow_up_assigned"
  // Transfers, to the people at the location that acts next.
  | "transfer_requested"
  | "transfer_declined"
  | "transfer_dispatched"
  | "transfer_received_short"
  // Chats: a chat the sales agent passed to the team, and a customer's
  // reply in a chat someone has taken.
  | "chat_needs_you"
  | "chat_customer_replied"
  // The store's Instagram needs connecting again, to who can do it.
  | "instagram_disconnected"
  // Deliveries by the store's own riders, each addressed to a person.
  | "delivery_new"
  | "delivery_ready"
  | "delivery_dispatch"
  | "delivery_assigned"
  | "delivery_failed"
  | "delivery_flagged"
  | "delivery_cancelled";

export type Notification = {
  id: string;
  createdAt: string;
  readAt: string | null;
  companyId: string;
  storeId: string | null;
  userId: string | null;
  type: NotificationType;
  title: string;
  body: string | null;
  data: Record<string, unknown> | null;
  channel: string;
};

export type NotificationUnreadCount = {
  count: number;
};

// The event shape RealtimeNotificationsService.emit() sends over Pusher
// — a subset of Notification's fields (no companyId/storeId/channel/
// readAt, since the client already knows which channel it came from and
// a freshly-arrived notification is always unread).
export type RealtimeNotificationEvent = {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  data: Record<string, unknown> | null;
  createdAt: string;
  /** The person it's addressed to; null for everyone who can see it.
   *  Absent from an older backend. */
  userId?: string | null;
  /** For company-wide: the permission needed to see it, if any. */
  permission?: string | null;
};

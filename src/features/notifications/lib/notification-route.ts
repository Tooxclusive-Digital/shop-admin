import type {
  Notification,
  RealtimeNotificationEvent,
} from "../types/notification.type";

/**
 * Resolves the admin route a notification should navigate to when
 * clicked, keyed off `type` + whichever entity id its `data` payload
 * carries (see the various *.service.ts notifications.create() call
 * sites in the backend for the exact field names each type sends).
 * Mirrors the mobile app's routeFromNotificationData
 * (app/shared/hooks/use-push-notifications.ts) — same type catalog,
 * admin routes instead of app screens.
 *
 * Returns null when there's nowhere sensible to go (e.g. the payload is
 * missing its id, or the type has no admin destination) — callers should
 * treat null as "just mark as read, don't navigate."
 */
export function notificationRoute(
  n: Pick<Notification, "type"> & {
    data: RealtimeNotificationEvent["data"];
  },
): string | null {
  const data = n.data ?? {};

  switch (n.type) {
    case "new_order":
    case "payment_received":
    case "order_cancelled":
    case "order_fulfilled":
    case "dispatch_requested":
    // Sent when an order is paid or synced with less stock than it needs —
    // the order is where the merchant restocks or refunds.
    case "stock_oversold": {
      const orderId = data.orderId as string | undefined;
      return orderId ? `/sales/orders/${orderId}` : null;
    }

    case "new_quote": {
      const quoteId = data.quoteId as string | undefined;
      return quoteId ? `/sales/rfqs/${quoteId}` : null;
    }

    case "new_booking_request":
    case "new_booking":
    case "booking_cancelled":
    case "deposit_received":
      // No standalone appointment detail route on admin web yet (it's
      // opened as a dialog from the calendar, keyed off local state, not
      // a URL) — land on the calendar itself rather than link to a page
      // that doesn't exist.
      return "/bookings/schedule";

    case "low_stock":
      return "/inventory";

    case "transfer_requested":
    case "transfer_declined":
    case "transfer_dispatched":
    case "transfer_received_short": {
      const transferId = data.transferId as string | undefined;
      return transferId ? `/inventory/transfers/${transferId}` : null;
    }

    // The 8:00 summary, stopped on 2026-12-30: older ones still link here.
    case "follow_ups_due":
      return "/sales/pipeline?view=list&due=1";

    // A deal or a follow-up made yours: the deal. A bulk hand-over has
    // no one deal, so it lands on the board.
    case "added_to_deal":
    case "follow_up_assigned":
    // One deal opens it; several land on the board, soonest needed first.
    case "deals_needed_soon": {
      const dealId = data.dealId as string | undefined;
      return dealId ? `/sales/pipeline/${dealId}` : "/sales/pipeline";
    }

    // A customer waiting in Chats: the chat itself (?c= opens it, whichever
    // store is chosen).
    case "chat_needs_you":
    case "chat_customer_replied": {
      const conversationId = data.conversationId as string | undefined;
      return conversationId ? `/chats?c=${conversationId}` : "/chats";
    }

    // Connected again from its card there.
    case "instagram_disconnected":
      return "/settings/integrations";

    // Deliveries: the delivery itself, whoever it went to.
    case "delivery_new":
    case "delivery_ready":
    case "delivery_dispatch":
    case "delivery_assigned":
    case "delivery_failed":
    case "delivery_flagged":
    case "delivery_cancelled": {
      const deliveryId = data.deliveryId as string | undefined;
      return deliveryId ? `/deliveries/${deliveryId}` : "/deliveries";
    }

    default:
      return null;
  }
}

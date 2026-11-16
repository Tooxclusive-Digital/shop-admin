import { FaGlobeAfrica } from "react-icons/fa";
import {
  findAbandonedCart,
  findOrder,
  findProduct,
  firstName,
} from "./tour-finders";
import type { TourDefinition } from "./tour-types";

/**
 * Tour 2 (docs/demo/tours.md): shoppers buy on Ìtura's own website and
 * their orders land in the dashboard. It saves nothing: Confirm Payment on
 * Zainab's transfer and Send recovery email on Halima's cart are ringed,
 * never pressed.
 */
export const websiteTour: TourDefinition = {
  id: "website",
  title: "Your own website",
  summary: "Ìtura's own online shop, and the orders it brings in.",
  length: "70 s",

  async find(api, storeId) {
    const [order, cart, product] = await Promise.all([
      findOrder(
        api,
        storeId,
        { status: "pending_payment", channel: "online" },
        "Zainab",
      ),
      findAbandonedCart(api, storeId, "Halima"),
      findProduct(api, storeId, "Ankara Puff-Sleeve Midi Dress"),
    ]);
    return {
      order: order?.id ?? null,
      orderNumber: order?.orderNumber ?? null,
      orderName: firstName(order?.customerName),
      cartName: cart
        ? [cart.customerFirstName, cart.customerLastName]
            .filter(Boolean)
            .join(" ")
        : null,
      cartFirst: cart?.customerFirstName ?? null,
      product,
    };
  },

  steps: [
    {
      route: () => "/dashboard",
      target: '[data-tour="view-store"]',
      title: "Your own online shop.",
      body: "Ìtura's website runs on SalesCenta, at its own address. View store opens it.",
    },
    {
      route: () => "/analytics/live",
      target: '[data-tour="live-today"]',
      title: "See today as it happens.",
      body: "Sales, orders and website visits so far today, and anyone shopping right now on the map.",
    },
    {
      route: (r) => (r.order ? "/sales/orders" : null),
      target: { selector: "tbody tr", text: "{orderNumber}" },
      title: "Their orders land here.",
      body: "In the same list as WhatsApp and the till, marked Online. {orderName} ordered on the website earlier today.",
    },
    {
      route: (r) => (r.order ? `/sales/orders/${r.order}` : null),
      target: '[data-tour="order-confirm-transfer"]',
      title: "Paid by transfer? Confirm it here.",
      body: "Card payments confirm themselves. A transfer waits for you to check your bank, then it's one click.",
    },
    {
      route: () => "/online-store",
      target: '[data-tour="theme-gallery"]',
      title: "Change the look without a developer.",
      body: "Pick a theme, add your photos and publish.",
    },
    {
      route: (r) => (r.product ? `/products/${r.product}` : null),
      target: '[data-tour="product-media"]',
      title: "Photos and video that sell.",
      body: "Up to 40 photos and a short video for every product, shown on your own site.",
    },
    {
      route: (r) => (r.cartName ? "/sales/abandoned-carts" : null),
      target: { selector: "tbody tr", text: "{cartName}" },
      title: "Didn't finish? Bring them back.",
      body: "{cartFirst} left items in their cart. One email sends them a link straight back to it.",
      actions: [
        { kind: "pause", ms: 1200 },
        { kind: "click", target: { selector: "tbody tr", text: "{cartName}" } },
        { kind: "pause", ms: 700 },
        { kind: "ring", target: '[data-tour="cart-send-recovery"]' },
      ],
      closeDialog: true,
    },
  ],

  result: {
    title: "A sale while you slept.",
    body: "Orders come in and get paid, without a single \u201chow much?\u201d chat.",
    icon: { Icon: FaGlobeAfrica, color: "#2563eb" },
    next: "till",
  },
};

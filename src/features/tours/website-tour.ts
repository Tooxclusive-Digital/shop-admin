import { FaGlobeAfrica } from "react-icons/fa";
import {
  findAbandonedCart,
  findOrder,
  findProduct,
  firstName,
} from "./tour-finders";
import type { TourDefinition } from "./tour-types";

/**
 * Tour 2: the store's own website, and the orders it brings in. It saves
 * nothing: Confirm Payment on a transfer and Send recovery email on a cart
 * are ringed, never pressed. Steps on an order or a cart use the store's
 * newest one and are skipped when there's none.
 */
export const websiteTour: TourDefinition = {
  id: "website",
  title: "Your own website",
  summary: "Your online shop, and the orders it brings in.",
  length: "70 s",
  needs: ["/online-store"],

  async find(api, storeId) {
    const [online, transfer, cart, product] = await Promise.all([
      findOrder(api, storeId, { channel: "online" }),
      findOrder(api, storeId, { channel: "online", status: "pending_payment" }),
      findAbandonedCart(api, storeId),
      findProduct(api, storeId),
    ]);
    return {
      orderNumber: online?.orderNumber ?? null,
      orderName: firstName(online?.customerName),
      transfer: transfer?.id ?? null,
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
      body: "Your website runs on SalesCenta, at its own address. View store opens it.",
    },
    {
      route: () => "/online-store",
      target: '[data-tour="theme-gallery"]',
      title: "Change the look without a developer.",
      body: "Pick a theme, add your photos and publish.",
    },
    {
      route: (r) => (r.product ? `/products/${r.product}` : null),
      needs: "/products",
      target: '[data-tour="product-media"]',
      title: "Photos and video that sell.",
      body: "Up to 40 photos and a short video for every product, shown on your own site.",
    },
    {
      route: () => "/analytics/live",
      needs: "/analytics",
      target: '[data-tour="live-today"]',
      title: "See today as it happens.",
      body: "Sales, orders and website visits so far today, and anyone shopping right now on the map.",
    },
    {
      route: (r) => (r.orderNumber ? "/sales/orders?channel=online" : null),
      needs: "/sales/orders",
      target: { selector: "tbody tr", text: "{orderNumber}" },
      title: "Website orders land here.",
      body: "In the same list as WhatsApp and the till, marked Online. {orderName} ordered on your website.",
    },
    {
      route: (r) => (r.transfer ? `/sales/orders/${r.transfer}` : null),
      needs: "/sales/orders",
      target: '[data-tour="order-confirm-transfer"]',
      title: "Paid by transfer? Confirm it here.",
      body: "Card payments confirm themselves. A transfer waits for you to check your bank, then it's one click.",
    },
    {
      route: (r) => (r.cartName ? "/sales/abandoned-carts" : null),
      needs: "/sales/abandoned-carts",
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
    body: "Orders come in and get paid, without a single “how much?” chat.",
    icon: { Icon: FaGlobeAfrica, color: "#2563eb" },
    next: "till",
  },
};

import type { DriveStep } from "driver.js";

export const OVERVIEW_TOUR_ID = "admin-tour";

/**
 * A single cross-page tour. Each step optionally carries a `route` — the
 * page its element lives on. useProductTour reads this to figure out
 * whether advancing to the next step requires a navigation first (see
 * that hook for the actual cross-page resume mechanism); steps with no
 * `route` are assumed to live on whatever page the tour was started
 * from (the nav/sidebar steps, present everywhere).
 */
export type TourStep = DriveStep & { route?: string };

export const adminTourSteps: TourStep[] = [
  // ── Nav — present on every route, no page requirement ──────────
  {
    element: '[data-tour="admin-store-switcher"]',
    popover: {
      title: "Everything here is scoped to one store",
      description:
        "Switch stores here and the whole admin — orders, products, analytics, settings — reloads scoped to whichever one you pick.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: '[data-tour="admin-sidebar"]',
    popover: {
      title: "Your day's work, and Settings at the foot",
      description:
        "This sidebar holds what you work in every day. Everything you set up once — payments, shipping, your storefront, your team — is under Settings at the bottom.",
      side: "right",
      align: "start",
    },
  },

  // ── Dashboard ────────────────────────────────────────────────
  {
    route: "/dashboard",
    element: '[data-tour="overview-date-range"]',
    popover: {
      title: "Every trend is vs. the period before it",
      description:
        "That +/- % next to each number isn't arbitrary — it's this range compared to the equivalent one right before it. Pick Last 30 days and the badges compare to the 30 days before that, automatically.",
      side: "bottom",
      align: "end",
    },
  },
  {
    route: "/dashboard",
    element: '[data-tour="overview-quick-links"]',
    popover: {
      title: "Not all of these follow your date range",
      description:
        "Recent orders and orders on hold reflect the period selected above — but dispatch requests and new quotes always show everything outstanding right now, no matter what range you're viewing.",
      side: "top",
      align: "start",
    },
  },

  // ── Orders ───────────────────────────────────────────────────
  {
    route: "/sales/orders",
    element: '[data-tour="orders-more-statuses"]',
    popover: {
      title: "Some statuses are hidden by default",
      description:
        "Draft, Lay-buy, Refunded, and Cancelled orders aren't shown as tabs above — they're tucked in here so the common statuses don't get crowded out.",
      side: "bottom",
      align: "start",
    },
  },
  {
    route: "/sales/orders",
    element: '[data-tour="orders-create-manual"]',
    popover: {
      title: "Orders don't only come from checkout",
      description:
        "Use this to record a sale you took by phone or in person — it walks you straight into the order so you can start fulfilling it right away.",
      side: "bottom",
      align: "end",
    },
  },

  // ── Products ─────────────────────────────────────────────────
  {
    route: "/products",
    element: '[data-tour="products-status-tabs"]',
    popover: {
      title: "Draft products aren't visible to customers",
      description:
        "New products land on \"Published\" only if you set them that way — anything left in Draft won't show on your storefront, and this page won't warn you unless you check that tab.",
      side: "bottom",
      align: "start",
    },
  },
  {
    route: "/products",
    element: '[data-tour="products-add"]',
    popover: {
      title: "This is the start of full catalog setup",
      description:
        "Not just a name and price — pricing, images, inventory, and variants all live behind this one button.",
      side: "bottom",
      align: "end",
    },
  },

  // ── Shipping ─────────────────────────────────────────────────
  {
    route: "/settings/shipping",
    element: '[data-tour="shipping-tabs"]',
    popover: {
      title: "Leaving states empty means nationwide",
      description:
        "It's not \"no coverage\" — an option with no states/regions selected applies everywhere, so leave it blank on purpose rather than trying to list every state.",
      side: "bottom",
      align: "start",
    },
  },

  // ── Payment methods ──────────────────────────────────────────
  {
    route: "/settings/payment-methods",
    element: '[data-tour="payment-methods-manual"]',
    popover: {
      title: "Start with what needs no setup",
      description:
        "Bank transfer, WhatsApp, and cash can go live right now with just your details — card payments are here whenever you're ready to add a gateway.",
      side: "top",
      align: "start",
    },
  },
];

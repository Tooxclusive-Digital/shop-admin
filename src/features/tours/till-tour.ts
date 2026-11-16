import { FaCashRegister } from "react-icons/fa";
import type { TourDefinition, TourHelpers } from "./tour-types";

const TILE = '[data-tour="till-product"]';
const CART = '[data-tour="till-cart"]';
const EXIT_SALES_VIEW = 'button[aria-label="Exit sales view"]';

/**
 * What this run changed, so the tidy-up undoes only that: a cashier's own
 * sale in progress, or their choice of sales view, is left as it was.
 */
const run = { addedToCart: false, wasInSalesView: false };

/**
 * Whether this browser holds a sale someone is ringing up, at any of the
 * store's tills (open-sale-storage.ts). The tour then shows the till
 * without touching its cart.
 */
function tillInUse(): boolean {
  try {
    return Object.keys(window.localStorage).some((key) => {
      if (!/:open-sale$/.test(key)) return false;
      const sale = JSON.parse(window.localStorage.getItem(key) ?? "null");
      return (
        !!sale &&
        ((sale.cart?.length ?? 0) > 0 || (sale.customItems?.length ?? 0) > 0)
      );
    });
  } catch {
    // Storage blocked: assume a sale, and leave the cart alone.
    return true;
  }
}

/** Taps the first two products that are in stock here. */
async function addSomeToTill(h: TourHelpers) {
  const tiles = [...document.querySelectorAll<HTMLButtonElement>(TILE)]
    .filter((b) => !b.disabled && b.getClientRects().length > 0)
    .slice(0, 2);
  for (const tile of tiles) {
    if (h.cancelled()) return;
    await h.ring(tile);
    await h.pause(800);
    tile.click();
    run.addedToCart = true;
    await h.pause(500);
  }
  if (tiles.length) await h.ring(CART);
}

/**
 * Tour 3: a sale at the counter. The till's cart lives in this browser,
 * so nothing reaches the server: Hold and Confirm Payment are ringed,
 * never pressed, and what the tour put in the cart is cleared when it
 * ends. When a sale is already being rung up, the tour shows the till
 * without adding to it.
 */
export const tillTour: TourDefinition = {
  id: "till",
  title: "The till",
  summary: "A sale at your counter, with held sales and receipts.",
  length: "60 s",
  needs: ["/sales/transaction"],

  async find() {
    run.addedToCart = false;
    run.wasInSalesView = !!document.querySelector(EXIT_SALES_VIEW);
    return { free: tillInUse() ? null : "yes" };
  },

  steps: [
    {
      // The till opens from Point of Sale, which narrows the sidebar to
      // the rail around it (sales view); the tidy-up puts it back.
      route: () => "/dashboard",
      target: 'a[href="/sales/transaction"]',
      title: "The till for your shop floor.",
      body: "On a computer, a tablet or the POS app. Each shop sells from its own stock.",
      actions: [
        { kind: "pause", ms: 1500 },
        { kind: "click", target: 'a[href="/sales/transaction"]' },
        { kind: "ring", target: '[data-tour="till-products"]' },
      ],
    },
    {
      route: (r) => (r.free ? "/sales/transaction" : null),
      target: '[data-tour="till-products"]',
      title: "Search, scan or tap.",
      body: "Every size shows its price and what's on the shelf here.",
      actions: [{ kind: "run", run: addSomeToTill }],
    },
    {
      route: () => "/sales/transaction",
      target: '[data-tour="till-hold"]',
      title: "Customer stepped away?",
      body: "Hold the sale and serve the next person. Held sales wait on this till until you pick them up.",
    },
    {
      route: () => "/sales/transaction",
      target: '[data-tour="till-add-customer"]',
      title: "Add who it's for, and a discount.",
      body: "Their purchase joins their history and earns them loyalty points.",
      actions: [
        { kind: "pause", ms: 2200 },
        { kind: "ring", target: '[data-tour="till-discount"]' },
      ],
    },
    {
      route: (r) => (r.free ? "/sales/transaction" : null),
      target: '[data-tour="till-complete"]',
      title: "Take card, cash or transfer.",
      body: "The receipt goes to their email, and the shelf count drops at once.",
      actions: [
        { kind: "pause", ms: 1200 },
        { kind: "click", target: '[data-tour="till-complete"]' },
        { kind: "pause", ms: 700 },
        { kind: "click", target: '[data-tour="till-method-pos_machine"]' },
        { kind: "pause", ms: 500 },
        { kind: "ring", target: '[data-tour="till-confirm"]' },
      ],
      closeDialog: true,
    },
    {
      route: () => "/inventory/transfers",
      needs: "/inventory/transfers",
      target: { selector: "button", text: "Create transfer" },
      title: "Running low at one shop?",
      body: "Send stock over from another location with a transfer. Both sides see it arrive.",
    },
  ],

  async tidy(h) {
    // After the step's own tidy-up has closed any dialog it opened.
    await h.pause(300);
    if (run.addedToCart) {
      if (h.has('[data-tour="till-clear"]')) {
        await h.click('[data-tour="till-clear"]');
        await h.click('[data-tour="till-clear-confirm"]');
      } else {
        // Off the till, its sale is kept in this browser until it's back;
        // the till was empty when the tour began, so this is the tour's.
        try {
          for (const key of Object.keys(window.localStorage)) {
            if (/:open-sale$/.test(key)) window.localStorage.removeItem(key);
          }
        } catch {
          // Storage blocked: the sale stays until it's cleared by hand.
        }
      }
      run.addedToCart = false;
    }
    if (!run.wasInSalesView && h.has(EXIT_SALES_VIEW)) {
      await h.click(EXIT_SALES_VIEW);
    }
  },

  result: {
    title: "Your counter, sorted.",
    body: "Sales, held orders, receipts and stock, on one screen.",
    icon: { Icon: FaCashRegister, color: "#0d9488" },
    next: "big-orders",
  },
};

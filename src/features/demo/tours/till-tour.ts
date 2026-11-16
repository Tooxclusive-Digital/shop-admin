import { FaCashRegister } from "react-icons/fa";
import type { TourDefinition, TourHelpers } from "./tour-types";

const SEARCH = '[data-tour="till-search"]';
const TILE = '[data-tour="till-product"]';
const CART = '[data-tour="till-cart"]';
const EXIT_SALES_VIEW = 'button[aria-label="Exit sales view"]';

const inCart = (name: string) =>
  (document.querySelector(CART)?.textContent ?? "").includes(name);

/**
 * Finds the product the way a cashier would, by searching, and taps a
 * size that's in stock (another if that one has sold out at Lekki).
 */
async function addToTill(h: TourHelpers, product: string, size?: string) {
  if (inCart(product)) return true;
  if (!(await h.type(SEARCH, product))) return false;
  await h.pause(900);
  const tiles = [...document.querySelectorAll<HTMLButtonElement>(TILE)].filter(
    (b) =>
      !b.disabled &&
      b.getClientRects().length > 0 &&
      (b.textContent ?? "").includes(product),
  );
  const tile =
    tiles.find((b) => !size || (b.textContent ?? "").includes(`/ ${size}`)) ??
    tiles[0];
  if (!tile) return false;
  await h.ring(tile);
  await h.pause(800);
  tile.click();
  await h.pause(500);
  return true;
}

/**
 * Tour 3 (docs/demo/tours.md): a walk-in sale at the Lekki shop, with a
 * held sale in the middle. The till's cart and held sales live in this
 * browser, so nothing reaches the server: Confirm Payment is ringed, never
 * pressed, and the cart is emptied when the tour ends.
 */
export const tillTour: TourDefinition = {
  id: "till",
  title: "The till",
  summary: "A walk-in sale at the Lekki shop, with a held sale in the middle.",
  length: "75 s",

  async find() {
    return {};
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
      route: () => "/sales/transaction",
      target: SEARCH,
      title: "Search, scan or tap.",
      body: "Every size shows its price and what's on the shelf here.",
      actions: [
        {
          kind: "run",
          run: async (h) => {
            if (!(await addToTill(h, "Senator Kaftan", "L"))) return;
            await addToTill(h, "Kufi Cap");
            await h.type(SEARCH, "");
            await h.ring(CART);
          },
        },
      ],
    },
    {
      route: () => "/sales/transaction",
      target: '[data-tour="till-hold"]',
      title: "Customer stepped away?",
      body: "Hold the sale and serve the next person. The cart clears for them.",
      actions: [
        // Next pressed while the last step was still searching.
        { kind: "type", target: SEARCH, text: "" },
        { kind: "pause", ms: 1800 },
        { kind: "click", target: '[data-tour="till-hold"]' },
      ],
    },
    {
      route: () => "/sales/transaction",
      target: '[data-tour="till-parked"]',
      title: "Pick it up where you left off.",
      body: "Held sales wait on this till until you need them.",
      actions: [
        { kind: "pause", ms: 1000 },
        { kind: "click", target: '[data-tour="till-parked"]' },
        { kind: "pause", ms: 600 },
        // Newest first: the one just held.
        { kind: "ring", target: '[data-tour="till-parked-sale"]' },
        { kind: "pause", ms: 1400 },
        { kind: "click", target: '[data-tour="till-parked-sale"]' },
        { kind: "pause", ms: 500 },
        { kind: "ring", target: CART },
      ],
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
      route: () => "/sales/transaction",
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
      target: { selector: "tbody tr", text: "In transit" },
      title: "Running low at Lekki?",
      body: "Send stock over from the warehouse with a transfer. Both sides see it arrive.",
    },
  ],

  async tidy(h) {
    // After the step's own tidy-up has closed any dialog it opened.
    await h.pause(300);
    if (h.has(SEARCH)) await h.type(SEARCH, "");
    if (h.has('[data-tour="till-clear"]')) {
      await h.click('[data-tour="till-clear"]');
      await h.click('[data-tour="till-clear-confirm"]');
    } else {
      // Off the till, its sale is kept in this browser until it's back.
      try {
        for (const key of Object.keys(window.localStorage)) {
          if (/^pos-till:.*:open-sale$/.test(key)) {
            window.localStorage.removeItem(key);
          }
        }
      } catch {
        // Storage blocked: the sale stays, as any visitor's would.
      }
    }
    if (h.has(EXIT_SALES_VIEW)) await h.click(EXIT_SALES_VIEW);
  },

  result: {
    title: "Your counter, sorted.",
    body: "Sales, held orders, receipts and stock, on one screen.",
    icon: { Icon: FaCashRegister, color: "#0d9488" },
    next: "big-orders",
  },
};

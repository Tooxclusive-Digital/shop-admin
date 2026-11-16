import { FaHandshake } from "react-icons/fa";
import { findDeal } from "./tour-finders";
import type { TourDefinition } from "./tour-types";

// Every month, so deals opened late last month are on the board too.
const BOARD = "/sales/pipeline?month=all";

/**
 * Tour 4 (docs/demo/tours.md): a hotel's quote, and an interior
 * designer's order with half paid up front. It saves nothing: Create Order
 * on Coral Lane's quote is ringed, never pressed, and the deposit and
 * balance are shown on Ìmọ́lẹ̀ Interiors' order, already in that state.
 */
export const bigOrdersTour: TourDefinition = {
  id: "big-orders",
  title: "Win bigger orders",
  summary: "A hotel's quote, and a designer's order with a deposit paid.",
  length: "60 s",

  async find(api, storeId) {
    const [hotel, designer] = await Promise.all([
      findDeal(api, storeId, "Coral Lane Suites: duvets for the new wing"),
      findDeal(api, storeId, "Ìmọ́lẹ̀ Interiors: Lekki show flat"),
    ]);
    const quote =
      hotel?.sales.quotes.find((q) => !q.archivedAt && q.status !== "converted")
        ?.id ?? null;
    const invoice =
      designer?.sales.invoices.find((i) => i.balanceMinor > 0)?.id ??
      designer?.sales.invoices[0]?.id ??
      null;
    return {
      hotel: hotel?.id ?? null,
      quote,
      designer: designer?.id ?? null,
      invoice,
    };
  },

  steps: [
    {
      route: () => BOARD,
      target: {
        selector: '[data-tour="deal-card"]',
        text: "duvets for the new wing",
      },
      title: "Your bigger sales, on one board.",
      body: "Hotels, offices and designers, from the first call to delivered.",
    },
    {
      route: (r) => (r.hotel ? `/sales/pipeline/${r.hotel}` : null),
      target: '[data-tour="deal-timeline"]',
      title: "Every call and visit, in one place.",
      body: "Nothing lives only in someone's head or phone.",
    },
    {
      route: (r) => (r.hotel ? `/sales/pipeline/${r.hotel}` : null),
      target: 'section[aria-labelledby="deal-sales"]',
      title: "A quote with your branding.",
      body: "They read it online or as a PDF, with your logo and your terms.",
    },
    {
      route: (r) => (r.quote ? `/sales/rfqs/${r.quote}` : null),
      target: '[data-tour="quote-create-order"]',
      title: "When they say yes, it's an order.",
      body: "One click turns the quote into an order and an invoice. No retyping.",
    },
    {
      route: (r) => (r.invoice ? `/sales/invoices/${r.invoice}` : null),
      target: '[data-tour="invoice-payments"]',
      title: "Here's one agreed last week.",
      body: "Ìmọ́lẹ̀ Interiors paid half up front. The balance waits on the invoice until it's paid.",
    },
    {
      route: (r) => (r.designer ? BOARD : null),
      target: { selector: '[data-tour="deal-card"]', text: "Lekki show flat" },
      title: "The board keeps up by itself.",
      body: "When the deposit came in, the deal moved to Confirmed without anyone dragging it.",
    },
    {
      route: () => "/analytics",
      target: { selector: "section", text: "owed to you" },
      title: "Know who still owes you.",
      body: "Every unpaid balance adds up here, so nothing slips.",
    },
  ],

  result: {
    title: "Deposit in, balance tracked.",
    body: "Quotes, deposits and balances for your bigger orders, in one place.",
    icon: { Icon: FaHandshake, color: "#7c3aed" },
    next: "numbers",
  },
};

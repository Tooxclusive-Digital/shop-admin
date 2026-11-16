import { FaHandshake } from "react-icons/fa";
import { findDeal, findInvoice, findOpenQuote } from "./tour-finders";
import type { TourDefinition } from "./tour-types";

// Every month, so deals opened late last month are on the board too.
const BOARD = "/sales/pipeline?month=all";

/**
 * Tour 4: bigger sales, from the board to a deposit and its balance. It
 * saves nothing: Add deal and Create Order are ringed, never pressed. The
 * steps on a deal, a quote or a part-paid invoice use the store's newest
 * one and are skipped when there's none.
 */
export const bigOrdersTour: TourDefinition = {
  id: "big-orders",
  title: "Win bigger orders",
  summary: "Quotes, deposits and balances for your bigger sales.",
  length: "60 s",
  needs: ["/sales/pipeline"],

  async find(api, storeId) {
    const [deal, quote, partPaid] = await Promise.all([
      findDeal(api, storeId),
      findOpenQuote(api, storeId),
      findInvoice(api, { storeId, status: "partially_paid" }),
    ]);
    return {
      deal: deal?.id ?? null,
      dealTitle: deal?.title ?? null,
      quote,
      partPaid,
    };
  },

  steps: [
    {
      route: () => BOARD,
      target: '[data-tour="pipeline-add-deal"]',
      title: "Your bigger sales, on one board.",
      body: "Hotels, offices and designers, from the first call to delivered. Add a deal when a big one starts.",
    },
    {
      route: (r) => (r.deal ? BOARD : null),
      target: { selector: '[data-tour="deal-card"]', text: "{dealTitle}" },
      title: "Each deal moves along as it goes.",
      body: "Drag it to the next stage, or let payments move it for you.",
    },
    {
      route: (r) => (r.deal ? `/sales/pipeline/${r.deal}` : null),
      target: '[data-tour="deal-timeline"]',
      title: "Every call and visit, in one place.",
      body: "Nothing lives only in someone's head or phone.",
    },
    {
      route: (r) => (r.deal ? `/sales/pipeline/${r.deal}` : null),
      target: 'section[aria-labelledby="deal-sales"]',
      title: "Quotes and invoices on the deal.",
      body: "They read a quote online or as a PDF, with your logo and your terms.",
    },
    {
      route: (r) => (r.quote ? `/sales/rfqs/${r.quote}` : null),
      needs: "/sales/rfqs",
      target: '[data-tour="quote-create-order"]',
      title: "When they say yes, it's an order.",
      body: "One click turns the quote into an order and an invoice. No retyping.",
    },
    {
      route: (r) => (r.partPaid ? `/sales/invoices/${r.partPaid}` : null),
      needs: "/sales/invoices",
      target: '[data-tour="invoice-payments"]',
      title: "Half up front, the rest later.",
      body: "A deposit is recorded against the invoice, and the balance waits there until it's paid.",
    },
    {
      route: () => "/analytics",
      needs: "/analytics",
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

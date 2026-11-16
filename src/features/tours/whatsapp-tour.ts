import { FaWhatsapp } from "react-icons/fa";
import { findInvoice, findOrder, findProduct, firstName } from "./tour-finders";
import type { TourDefinition } from "./tour-types";

/**
 * Tour 1: an order taken in a WhatsApp chat, from the form to paid. It
 * saves nothing: the new-order form is shown and left, and Record Payment
 * is opened, ringed and closed. The steps on an existing order use the
 * store's newest one, WhatsApp first, and are skipped when there's none.
 */
export const whatsappTour: TourDefinition = {
  id: "whatsapp",
  title: "From WhatsApp to paid",
  summary: "Record an order from a chat, then get it paid and sent.",
  length: "70 s",
  needs: ["/sales/orders"],

  async find(api, storeId) {
    const [whatsapp, unpaid, any, product] = await Promise.all([
      findOrder(api, storeId, { channel: "whatsapp" }),
      findOrder(api, storeId, { status: "pending_payment" }),
      findOrder(api, storeId),
      findProduct(api, storeId),
    ]);
    const order = whatsapp ?? any;
    const invoice = order
      ? await findInvoice(api, { orderId: order.id })
      : null;
    return {
      order: order?.id ?? null,
      orderName: firstName(order?.customerName),
      invoice,
      unpaid: unpaid?.id ?? null,
      product,
    };
  },

  steps: [
    {
      route: () => "/dashboard",
      target: '[data-tour="overview-needs-you"]',
      title: "One place for every sale.",
      body: "WhatsApp, Instagram, your website and the till all land here, with what needs you first.",
    },
    {
      route: () => "/sales/orders",
      target: '[data-tour="orders-create-manual"]',
      title: "Took an order in a chat?",
      body: "Record it here, so it's an order with an invoice, not a screenshot.",
      actions: [
        { kind: "pause", ms: 1400 },
        { kind: "click", target: '[data-tour="orders-create-manual"] a' },
        { kind: "ring", target: '[data-tour="new-order-items"]' },
      ],
    },
    {
      route: () => "/sales/orders/new",
      target: '[data-tour="new-order-items"]',
      title: "Add what they asked for.",
      body: "Pick products and sizes, with each one's price and what's in stock.",
    },
    {
      route: () => "/sales/orders/new",
      target: '[data-tour="new-order-customer"]',
      title: "Who it's for.",
      body: "Find the customer, or add a new one. Their saved address goes on the order.",
    },
    {
      route: () => "/sales/orders/new",
      target: '[data-tour="new-order-details"]',
      title: "Where it came from.",
      body: "Mark it WhatsApp, Instagram or walk-in, so you see which chats bring sales.",
      actions: [
        { kind: "pause", ms: 1800 },
        { kind: "ring", target: '[data-tour="new-order-create"]' },
      ],
    },
    {
      route: (r) => (r.order ? `/sales/orders/${r.order}` : null),
      target: '[data-tour="order-facts"]',
      title: "Here's one of yours.",
      body: "The order, with the channel it came from and {orderName}'s details.",
    },
    {
      route: (r) => (r.invoice ? `/sales/invoices/${r.invoice}` : null),
      needs: "/sales/invoices",
      target: '[data-tour="invoice-document"]',
      title: "The invoice is already made.",
      body: "With your logo and bank details. Download it and send it in the chat.",
    },
    {
      route: (r) => (r.unpaid ? `/sales/orders/${r.unpaid}` : null),
      target: '[data-tour="order-record-payment"]',
      title: "Paid by transfer?",
      body: "Record it once, and the order, the invoice and the receipt all update.",
      actions: [
        { kind: "pause", ms: 1200 },
        { kind: "click", target: '[data-tour="order-record-payment"]' },
        { kind: "pause", ms: 600 },
        { kind: "ring", target: '[role="dialog"] button[type="submit"]' },
      ],
      closeDialog: true,
    },
    {
      route: (r) => (r.product ? `/products/${r.product}` : null),
      needs: "/products",
      target: '[data-tour="product-variations-tab"]',
      title: "Stock you can trust.",
      body: "Every size has its own count at each location, and every sale updates it.",
      actions: [
        { kind: "pause", ms: 900 },
        { kind: "click", target: '[data-tour="product-variations-tab"]' },
        { kind: "pause", ms: 500 },
        { kind: "ring", target: '[data-tour="product-variants-table"]' },
      ],
    },
  ],

  result: {
    title: "From chat to paid and sent.",
    body: "Every WhatsApp order becomes an invoice, a payment, a receipt and a stock count, without a notebook.",
    // The order page's WhatsApp mark and colour (orders channel-options).
    icon: { Icon: FaWhatsapp, color: "#25d366" },
    next: "website",
  },
};

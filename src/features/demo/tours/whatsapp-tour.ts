import type { AxiosInstance } from "axios";
import { FaWhatsapp } from "react-icons/fa";
import type { TourDefinition } from "./tour-types";

type OrderRow = { id: string; customerName?: string | null };

/**
 * The newest order matching these filters, named first when a name is
 * given. Visitors can move a named order on before the night's rebuild,
 * so the demo setup makes spares in the same state to fall back on
 * (backend demo-history tourStories).
 */
async function findOrder(
  api: AxiosInstance,
  storeId: string,
  filters: { status: string; channel: string },
  name: string,
): Promise<OrderRow | null> {
  for (const search of [name, undefined]) {
    const res = await api.get("/api/orders", {
      params: { storeId, ...filters, search, limit: 1, offset: 0 },
    });
    const row = (res.data?.data?.rows ?? [])[0] as OrderRow | undefined;
    if (row) return row;
  }
  return null;
}

const firstName = (row: OrderRow | null) =>
  row?.customerName?.trim().split(/\s+/)[0] ?? null;

/**
 * Tour 1 (docs/demo/tours.md): a WhatsApp order from chat to paid and
 * sent. It saves nothing: payment is shown on Chiamaka's order without
 * pressing Record Payment, and the result on Emeka's order from yesterday,
 * already paid and sent.
 */
export const whatsappTour: TourDefinition = {
  id: "whatsapp",
  title: "From WhatsApp to paid",
  summary: "A real order, from a WhatsApp chat to paid and sent.",
  length: "75 s",

  async find(api, storeId) {
    const [waiting, sent, product] = await Promise.all([
      findOrder(
        api,
        storeId,
        { status: "pending_payment", channel: "whatsapp" },
        "Chiamaka",
      ),
      findOrder(
        api,
        storeId,
        { status: "fulfilled", channel: "whatsapp" },
        "Emeka",
      ),
      api
        .get("/api/catalog/products/admin", {
          params: { storeId, search: "Adire Wrap Dress", limit: 1, offset: 0 },
        })
        .then((res) => {
          const payload = res.data?.data ?? res.data;
          return ((payload?.items ?? [])[0]?.id as string | undefined) ?? null;
        }),
    ]);

    let invoice: string | null = null;
    if (waiting) {
      const res = await api.get("/api/invoices", {
        params: { orderId: waiting.id, limit: 5, offset: 0 },
      });
      const rows: { id: string; status: string }[] = res.data?.data?.rows ?? [];
      invoice = rows.find((r) => r.status !== "void")?.id ?? null;
    }

    return {
      waiting: waiting?.id ?? null,
      waitingName: firstName(waiting),
      invoice,
      sent: sent?.id ?? null,
      sentName: firstName(sent),
      product,
    };
  },

  steps: [
    {
      route: () => "/dashboard",
      target: '[data-tour="overview-needs-you"]',
      title: "One place for every sale.",
      body: "WhatsApp, Instagram, your website and the till all land here. {waitingName} has just ordered on WhatsApp.",
    },
    {
      route: (r) => (r.waiting ? `/sales/orders/${r.waiting}` : null),
      target: '[data-tour="order-facts"]',
      title: "The order, with the channel it came from.",
      body: "Items, sizes and {waitingName}'s details, without copying anything out of a chat.",
    },
    {
      route: (r) => (r.invoice ? `/sales/invoices/${r.invoice}` : null),
      target: '[data-tour="invoice-document"]',
      title: "The invoice is already made.",
      body: "With your logo and bank details. Download it and send it to {waitingName} on WhatsApp.",
    },
    {
      route: (r) => (r.waiting ? `/sales/orders/${r.waiting}` : null),
      target: '[data-tour="order-record-payment"]',
      title: "{waitingName} pays by transfer.",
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
      route: (r) => (r.sent ? `/sales/orders/${r.sent}` : null),
      target: '[data-tour="order-payments"]',
      title: "Here's one from yesterday.",
      body: "{sentName} paid by transfer, and the receipt went to their inbox with your name on it.",
    },
    {
      route: (r) => (r.sent ? `/sales/orders/${r.sent}` : null),
      target: '[data-tour="order-facts"]',
      title: "Packed and sent.",
      body: "It went out from the Ikeja warehouse, and the stock came off by itself, so you never sell what you don't have.",
    },
    {
      route: (r) => (r.product ? `/products/${r.product}` : null),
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
  },
};

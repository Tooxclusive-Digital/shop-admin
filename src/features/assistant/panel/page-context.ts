import { AGENT_PATH } from "@/features/agent/agent-paths";

/** Rows the merchant ticked in a table and asked the assistant about. */
export type AssistantSelection = {
  kind: "orders" | "products" | "customers";
  /** At most 50: what the bar sends; the label is what the model reads. */
  items: { id: string; label: string }[];
};

/**
 * Where the merchant is when they ask, sent with each message (the
 * backend's PageContextDto): a page label, the record on screen, and any
 * rows they ticked. A backend that doesn't know `selection` drops it.
 */
export type AssistantPageContext = {
  page: string;
  entityId?: string;
  selection?: AssistantSelection;
};

export const SELECTION_MAX = 50;

const ID = "([0-9a-fA-F-]{36})";

// Label, then whether the last part of the path is the record on screen.
const PAGES: [RegExp, string][] = [
  [/^\/dashboard\/?$/, "dashboard_overview"],
  [new RegExp(`^/sales/orders/${ID}`), "order_detail"],
  [/^\/sales\/orders\/new/, "new_order"],
  [/^\/sales\/orders/, "orders_list"],
  [new RegExp(`^/products/${ID}`), "product_detail"],
  [/^\/products\/bundles/, "bundles"],
  [/^\/products\/categories/, "product_categories"],
  [/^\/products\/new/, "new_product"],
  [/^\/products/, "products_list"],
  [/^\/collections/, "collections"],
  [/^\/reviews/, "reviews"],
  [new RegExp(`^/customers/${ID}`), "customer_detail"],
  [/^\/customers/, "customers_list"],
  [new RegExp(`^/sales/rfqs/${ID}`), "quote_detail"],
  [/^\/sales\/rfqs/, "quotes_list"],
  [new RegExp(`^/sales/invoices/${ID}`), "invoice_detail"],
  [/^\/sales\/invoices/, "invoices_list"],
  [new RegExp(`^/sales/pipeline/${ID}`), "deal_detail"],
  [/^\/sales\/pipeline/, "deals_board"],
  [/^\/sales\/follow-ups/, "follow_ups"],
  [/^\/sales\/activities/, "deal_activities"],
  [/^\/sales\/payment-links/, "payment_links"],
  [/^\/sales\/abandoned-carts/, "abandoned_carts"],
  [/^\/sales\/payments-received/, "payments_received"],
  [/^\/sales\/payouts/, "payouts"],
  [/^\/sales\/expenses/, "expenses"],
  [/^\/bookings\/schedule/, "bookings_schedule"],
  [/^\/bookings/, "booking_services"],
  [/^\/inventory\/transfers/, "stock_transfers"],
  [/^\/inventory\/dispatches/, "dispatches"],
  [/^\/inventory\/movements/, "stock_movements"],
  [/^\/inventory/, "inventory"],
  [/^\/automations/, "automations"],
  [/^\/analytics/, "analytics"],
  [/^\/reports/, "reports"],
  [/^\/marketing\/discounts/, "discounts"],
  [/^\/marketing\/campaigns/, "campaigns"],
  [/^\/loyalty/, "loyalty"],
  [/^\/content\/blog/, "blog"],
  [/^\/online-store/, "online_store"],
  [/^\/settings/, "settings"],
];

/** The page the merchant is on, as the backend's page label. */
export function pageContextFor(
  pathname: string | null,
): { page: string; entityId?: string } | undefined {
  if (!pathname) return undefined;
  for (const [pattern, page] of PAGES) {
    const match = pathname.match(pattern);
    if (match) return match[1] ? { page, entityId: match[1] } : { page };
  }
  const first = pathname.split("/").filter(Boolean)[0];
  return first
    ? { page: first.replace(/[^a-z0-9]+/gi, "_").slice(0, 64) }
    : undefined;
}

/**
 * Pages with the assistant built in, or with no room beside them: the AI
 * Assistant itself, the till (its own rail), Temi and Chats. No panel,
 * no Ask button and no ⌘J there.
 */
const NO_PANEL = [
  "/assistant",
  "/sales/transaction",
  AGENT_PATH,
  "/chats",
  "/onboarding",
];

export function panelAllowedOn(pathname: string | null) {
  if (!pathname) return false;
  return !NO_PANEL.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export type PanelSuggestion = {
  question: string;
  permission?: string;
};

const ORDERS: PanelSuggestion[] = [
  {
    question: "Which unpaid orders should I chase today?",
    permission: "orders.read",
  },
  { question: "What needs fulfilling today?", permission: "orders.read" },
  {
    question: "How are sales this week compared with last week?",
    permission: "analytics.read",
  },
];
const PRODUCTS: PanelSuggestion[] = [
  {
    question: "Which products are running low on stock?",
    permission: "inventory.read",
  },
  {
    question: "Which products have no description?",
    permission: "products.read",
  },
  {
    question: "What are my best sellers this month?",
    permission: "analytics.read",
  },
];
const CUSTOMERS: PanelSuggestion[] = [
  { question: "Who are my best customers?", permission: "analytics.read" },
  {
    question: "Which customers haven't ordered in the last 90 days?",
    permission: "customers.read",
  },
];
const BOOKINGS: PanelSuggestion[] = [
  {
    question: "What bookings do I have today?",
    permission: "bookings.appointments.read",
  },
  {
    question: "How are bookings doing this month?",
    permission: "bookings.appointments.read",
  },
];
const ANYWHERE: PanelSuggestion[] = [
  { question: "How are sales today?", permission: "analytics.read" },
  { question: "Show me my latest orders.", permission: "orders.read" },
];

/** Two or three questions for the page, for when the panel's chat is empty. */
export function suggestionsFor(
  page: string | undefined,
  { bookingsEnabled }: { bookingsEnabled: boolean },
): PanelSuggestion[] {
  if (!page) return ANYWHERE;
  if (page.startsWith("order")) return ORDERS;
  if (page.startsWith("product") || page === "inventory") return PRODUCTS;
  if (page.startsWith("customer")) return CUSTOMERS;
  if (page.startsWith("booking")) return bookingsEnabled ? BOOKINGS : ANYWHERE;
  return bookingsEnabled && page === "dashboard_overview"
    ? [...BOOKINGS.slice(0, 1), ...ANYWHERE]
    : ANYWHERE;
}

/** "orders" → "3 orders selected", "1 product selected". */
export function selectionLabel(selection: AssistantSelection) {
  const n = selection.items.length;
  const noun = n === 1 ? selection.kind.replace(/s$/, "") : selection.kind;
  return `${n} ${noun} selected`;
}

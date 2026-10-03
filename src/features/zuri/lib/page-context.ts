/**
 * Maps the current admin route to a semantic label sent to Zuri as a hint
 * about what the merchant is looking at, so vague questions ("what does
 * this mean?", "why is this so low?") can be read against the page instead
 * of answered blind.
 *
 * Labels are deliberately semantic rather than raw paths: they survive a
 * route rename, and the model reads "orders_list" far better than
 * "/sales/orders". The backend treats the label as a plain hint and accepts
 * unknown ones, so adding a route here needs no backend deploy.
 */

type Rule = {
  /** Matched against the pathname, most specific first. */
  test: RegExp;
  page: string;
  /** Capture group holding the record id, when the route has one. */
  entityGroup?: number;
};

// Order matters: the first match wins, so detail routes must precede the
// list routes they sit under.
const RULES: Rule[] = [
  { test: /^\/dashboard/, page: "dashboard_overview" },

  { test: /^\/products\/new/, page: "product_create" },
  { test: /^\/products\/bundles/, page: "bundles" },
  { test: /^\/products\/categories/, page: "product_categories" },
  {
    test: /^\/products\/([^/]+)\/variants/,
    page: "product_variants",
    entityGroup: 1,
  },
  { test: /^\/products\/([^/]+)/, page: "product_detail", entityGroup: 1 },
  { test: /^\/products/, page: "products_list" },
  { test: /^\/collections/, page: "collections" },
  { test: /^\/reviews/, page: "product_reviews" },
  { test: /^\/barcodes/, page: "barcodes" },

  { test: /^\/sales\/orders\/manual-orders/, page: "manual_orders" },
  { test: /^\/sales\/orders\/([^/]+)/, page: "order_detail", entityGroup: 1 },
  { test: /^\/sales\/orders/, page: "orders_list" },
  { test: /^\/sales\/abandoned-carts/, page: "abandoned_carts" },
  { test: /^\/sales\/payment-links/, page: "payment_links" },
  { test: /^\/sales\/rfqs\/([^/]+)/, page: "quote_detail", entityGroup: 1 },
  { test: /^\/sales\/rfqs/, page: "quotes_list" },
  {
    test: /^\/sales\/invoices\/([^/]+)/,
    page: "invoice_detail",
    entityGroup: 1,
  },
  { test: /^\/sales\/invoices/, page: "invoices_list" },
  { test: /^\/sales\/payments-received/, page: "payments_received" },
  { test: /^\/sales\/payouts/, page: "payouts" },

  { test: /^\/customers\/([^/]+)/, page: "customer_detail", entityGroup: 1 },
  { test: /^\/customers/, page: "customers_list" },

  { test: /^\/inventory\/movements/, page: "stock_movements" },
  { test: /^\/inventory\/transfers/, page: "inventory_transfers" },
  { test: /^\/inventory\/dispatches/, page: "dispatches" },
  { test: /^\/inventory/, page: "inventory_overview" },

  { test: /^\/bookings\/schedule/, page: "booking_schedule" },
  { test: /^\/bookings\/location/, page: "booking_location" },
  { test: /^\/bookings\/services/, page: "booking_services" },
  { test: /^\/bookings/, page: "bookings" },

  { test: /^\/analytics\/pages/, page: "page_analytics" },
  { test: /^\/analytics/, page: "analytics" },
  { test: /^\/reports/, page: "reports" },

  { test: /^\/marketing\/campaigns/, page: "campaigns" },
  { test: /^\/marketing\/credits/, page: "marketing_credits" },
  { test: /^\/marketing\/discounts/, page: "discounts" },
  { test: /^\/loyalty/, page: "loyalty" },

  { test: /^\/content\/blog/, page: "blog" },
  { test: /^\/content\/files/, page: "media_files" },
  { test: /^\/contact-emails/, page: "contact_submissions" },
  { test: /^\/online-store/, page: "online_store" },
  { test: /^\/billing/, page: "billing" },

  { test: /^\/settings\/access-control/, page: "team_access_control" },
  { test: /^\/settings\/payment-methods/, page: "payment_methods" },
  { test: /^\/settings\/tax-settings/, page: "tax_settings" },
  { test: /^\/settings\/invoice-template/, page: "invoice_template" },
  { test: /^\/settings\/integrations/, page: "integrations" },
  { test: /^\/settings\/developers/, page: "api_and_webhooks" },
  { test: /^\/settings\/inventory\/locations/, page: "inventory_locations" },
  { test: /^\/settings\/audit-logs/, page: "audit_logs" },
  { test: /^\/settings\/email-configuration/, page: "email_configuration" },
  { test: /^\/settings\/domains/, page: "domains" },
  { test: /^\/settings\/stores/, page: "stores" },
  { test: /^\/settings\/account/, page: "business_details" },
  { test: /^\/settings\/profile/, page: "profile" },
  { test: /^\/settings\/shipping/, page: "shipping" },
  { test: /^\/shipping/, page: "shipping" },
  { test: /^\/pickup-locations/, page: "pickup_locations" },
  { test: /^\/settings/, page: "settings" },
];

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ZuriPageContext = {
  page: string;
  entityId?: string;
};

/**
 * Returns undefined for an unmapped route rather than guessing a label —
 * the backend then behaves exactly as it did before page context existed.
 */
export function resolvePageContext(
  pathname: string | null | undefined,
): ZuriPageContext | undefined {
  if (!pathname) return undefined;

  for (const rule of RULES) {
    const match = rule.test.exec(pathname);
    if (!match) continue;

    const entityId = rule.entityGroup ? match[rule.entityGroup] : undefined;

    // Only real record ids are worth sending. Route segments like "new" are
    // captured by the same pattern but identify no record, and the backend
    // validates entityId as a UUID, so anything else would be rejected
    // outright and take the whole request with it.
    return entityId && UUID_RE.test(entityId)
      ? { page: rule.page, entityId }
      : { page: rule.page };
  }

  return undefined;
}

/**
 * Home's "Do more with SalesCenta" cards: which ones a person sees.
 *
 * Every card the person can use that the store hasn't tried yet shows,
 * in this order. A card leaves for good once anyone in the store has
 * used its feature (backend: GET /api/dashboard/feature-discovery). When
 * none are left, the row becomes everyday actions instead.
 *
 * The photos are Unsplash photos (Unsplash License) kept on our CDN, so
 * nothing loads from Unsplash at runtime.
 */

/** Mirrors backend's FeatureDiscovery (feature-discovery.service.ts). */
export type FeatureDiscovery = {
  campaignSent: boolean;
  quoteSent: boolean;
  posSale: boolean;
  creditGiven: boolean;
  followUpMade: boolean;
  /** Missing until the backend that reports it is deployed: reads as not yet. */
  discountCreated?: boolean;
};

export type DiscoveryCard = {
  key: string;
  /** The feature's name, small above the title. Everyday actions have none. */
  label?: string;
  title: string;
  body?: string;
  action: string;
  href: string;
  image: string;
};

export type DiscoveryInput = {
  used: FeatureDiscovery;
  plugins: { campaigns?: boolean; follow_ups?: boolean };
  /** What the plan includes (a trial includes everything). */
  plan: { emailCampaigns: boolean; discountCodes: boolean; pos: boolean };
  /** False for a store that only takes bookings. */
  hasProducts: boolean;
  can: (permission: string) => boolean;
};

const IMAGES = "https://cdn.salescenta.com/platform/home-cards/2026-12-09";

export function pickDiscoveryCards(input: DiscoveryInput): DiscoveryCard[] {
  const { used, plugins, plan, can } = input;
  // Plugins are settings: someone who can't change settings only sees a
  // plugin's card once it is already on.
  const canSettings = can("settings.manage_general");

  const features: (DiscoveryCard | false)[] = [
    !used.campaignSent &&
      plan.emailCampaigns &&
      can("campaigns.manage") &&
      (plugins.campaigns === true || canSettings) && {
        key: "campaigns",
        label: "Email campaigns",
        title: "Send your first campaign",
        body: "Drag in products and send to customers who said yes to email.",
        ...(plugins.campaigns === true
          ? { action: "Create a campaign", href: "/marketing/campaigns/new" }
          : { action: "Turn on campaigns", href: "/plugins" }),
        image: `${IMAGES}/campaigns.jpg`,
      },
    !used.discountCreated &&
      input.hasProducts &&
      plan.discountCodes &&
      can("discounts.create") && {
        key: "discounts",
        label: "Discount codes",
        title: "Run a sale with a code",
        body: "Make a code for a sale or a first order, and see how often it's used.",
        action: "Create a code",
        href: "/marketing/discounts/new",
        image: `${IMAGES}/discounts.jpg`,
      },
    !used.quoteSent &&
      input.hasProducts &&
      can("quotes.create") && {
        key: "quotes",
        label: "Quotes",
        title: "Send a quote that becomes an order",
        body: "Price a big order, send it as a PDF, convert it once they agree.",
        action: "Create a quote",
        href: "/sales/rfqs/new",
        image: `${IMAGES}/quotes.jpg`,
      },
    !used.posSale &&
      input.hasProducts &&
      plan.pos &&
      can("orders.create") && {
        key: "pos",
        label: "Point of sale",
        title: "Sell in store from the till",
        body: "Ring up sales at the counter. Stock updates online at the same time.",
        action: "Open the till",
        href: "/sales/transaction",
        image: `${IMAGES}/pos.jpg`,
      },
    !used.creditGiven &&
      (can("orders.refund") || can("customers.credit.adjust")) && {
        key: "credit",
        label: "Store credit",
        title: "Give credit instead of cash back",
        body: "Turn a return into credit the customer spends on their next order.",
        action: "Open customers",
        href: "/customers",
        image: `${IMAGES}/credit.jpg`,
      },
    !used.followUpMade &&
      can("deals.create") &&
      (plugins.follow_ups === true || canSettings) && {
        key: "follow-ups",
        label: "Follow-ups",
        title: "Never lose a lead",
        body: "Set a date to call back, and Home reminds you when it's due.",
        ...(plugins.follow_ups === true
          ? { action: "Add a follow-up", href: "/sales/follow-ups" }
          : { action: "Turn on follow-ups", href: "/plugins" }),
        image: `${IMAGES}/followups.jpg`,
      },
  ];

  const shown = features.filter((card): card is DiscoveryCard => !!card);
  if (shown.length) return shown;

  const everyday: (DiscoveryCard | false)[] = [
    input.hasProducts &&
      can("orders.manual.create") && {
        key: "new-order",
        title: "Take an order",
        action: "New order",
        href: "/sales/orders/new",
        image: `${IMAGES}/new-order.jpg`,
      },
    can("products.create") && {
      key: "add-product",
      title: "List something new",
      action: "Add a product",
      href: "/products/new",
      image: `${IMAGES}/add-product.jpg`,
    },
    input.hasProducts &&
      can("quotes.create") && {
        key: "new-quote",
        title: "Price a big order",
        action: "New quote",
        href: "/sales/rfqs/new",
        image: `${IMAGES}/quotes.jpg`,
      },
  ];

  return everyday.filter((card): card is DiscoveryCard => !!card);
}

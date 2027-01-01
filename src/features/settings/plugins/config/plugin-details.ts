import type { PluginKey } from "../types/plugin.type";

/**
 * What each plugin's own page says: a line for its card, what it is,
 * what it adds to the admin and the website, what it costs, and what
 * deactivating it does.
 *
 * Kept here with the icons (plugin-display.ts) rather than in the
 * backend registry: the backend owns what a plugin is and whether it can
 * be deactivated; this is how we explain it.
 */
export type PluginDetails = {
  /** One line, on its card. */
  tagline: string;
  about: string[];
  /** Where it shows up once active. */
  adds: string[];
  /** The plugin's own page in the admin. */
  open?: { label: string; href: string };
  /** Only for plugins that spend credits or are billed. */
  cost?: string;
  /** What stops when it's deactivated (nothing is deleted). */
  whenOff: string;
};

export const PLUGIN_DETAILS: Record<PluginKey, PluginDetails> = {
  invoicing: {
    tagline: "A numbered invoice for every order.",
    about: [
      "Every order gets a numbered, dated invoice your customer can download or be emailed: the kind an accountant or a business customer expects, rather than an order simply marked paid.",
      "Worth activating the moment you sell to other businesses, even now and then.",
    ],
    adds: [
      "Invoices in your sidebar, with every invoice and its payments",
      "An invoice on each order, to download or email",
    ],
    open: { label: "Open Invoices", href: "/sales/invoices" },
    whenOff: "Invoices leaves your sidebar.",
  },
  follow_ups: {
    tagline: "A sales pipeline for businesses that sell through quotes.",
    about: [
      "Every enquiry becomes a deal on a board, and every open deal has a dated next step. The board shows what needs attention first.",
      "Deals move on their own when a quote is sent or a deposit is paid, and an enquiry from your website opens one by itself.",
    ],
    adds: [
      "Sales CRM in your sidebar: the deals board, and what your team logs on each deal",
      "A count of the follow-ups due today, beside it",
    ],
    open: { label: "Open Pipeline", href: "/sales/pipeline" },
    cost: "₦15,000 a month for up to 5 people, or ₦25,000 for 6 or more, billed on top of your plan. The first 30 days are free.",
    whenOff: "Sales CRM leaves your sidebar. Your deals are kept.",
  },
  payment_links: {
    tagline: "Get paid with a link, without a shop visit.",
    about: [
      "Make a checkout link for a set amount and send it to a customer over WhatsApp, email or anywhere else. They pay without browsing your website.",
      "Useful for a custom quote, a deposit, or anyone who wants to pay you outside your usual shop.",
    ],
    adds: ["Payment Links in your sidebar, to make and track links"],
    open: { label: "Open Payment Links", href: "/sales/payment-links" },
    whenOff: "Payment Links leaves your sidebar.",
  },
  bundles: {
    tagline: "Sell products together as one listing.",
    about: [
      "Sell two or more of your products as one listing: a gift set, a bedding set, a “buy the pair” offer.",
      "Shoppers pick a colour or size for each item, from the ones you offer. The price is a discount off what they pick, or one fixed price for the set, and each item’s stock moves when the bundle sells.",
    ],
    adds: [
      "Bundles under Products, to set them up",
      "Bundle listings on your website",
    ],
    open: { label: "Open Bundles", href: "/products/bundles" },
    whenOff: "Bundles leaves your sidebar and bundles can't be sold.",
  },
  campaigns: {
    tagline: "Email and text your whole customer list.",
    about: [
      "Write once and send to your customers by email or text: a new arrival, a sale, a holiday opening.",
      "Send now or schedule it, and see who opened it.",
    ],
    adds: ["Campaigns in the sidebar, with a drag-and-drop email builder"],
    open: { label: "Open Campaigns", href: "/marketing/campaigns" },
    cost: "Each email uses 4 credits. Texts use credits too.",
    whenOff: "Campaigns leaves your sidebar.",
  },
  loyalty: {
    tagline: "Customers earn points and spend them later.",
    about: [
      "Customers earn points on what they spend and redeem them for a discount on a later order. You set what a point is worth.",
      "It runs by itself once it's active: no codes to hand out, just a running balance on each customer.",
    ],
    adds: [
      "Loyalty in the sidebar, to set how points are earned and spent",
      "A points balance on each customer",
    ],
    open: { label: "Open Loyalty", href: "/loyalty" },
    whenOff: "Loyalty leaves your sidebar and customers stop earning points.",
  },
  abandoned_carts: {
    tagline: "Remind customers what they left in their cart.",
    about: [
      "When a signed-in customer adds something to their cart and leaves without paying, they get a reminder email a little later with what they left behind.",
      "You can also see every abandoned cart yourself, to follow up your own way.",
    ],
    adds: [
      "Abandoned Carts in your sidebar",
      "Reminder emails to customers who leave a cart",
    ],
    open: { label: "Open Abandoned Carts", href: "/sales/abandoned-carts" },
    cost: "Each reminder email uses 4 credits.",
    whenOff: "Reminder emails stop and Abandoned Carts leaves your sidebar.",
  },
  reviews: {
    tagline: "Reviews from verified buyers on your website.",
    about: [
      "Customers rate and review what they bought, and their reviews show on your product pages, and on service pages if you take bookings.",
      "Reviews written from a review link are marked Verified buyer and go up straight away. Anyone else can still write one on your website, but it waits for you to approve it.",
      "With more than one store, choose below which of them take reviews.",
    ],
    adds: [
      "Reviews in the sidebar, to approve and manage them",
      "Stars and reviews on your product and service pages",
      "A Review link button on fulfilled orders and completed appointments",
    ],
    open: { label: "Open Reviews", href: "/reviews" },
    cost: "Review emails use 4 credits each. Copying a review link is free.",
    whenOff:
      "Reviews and stars leave your website, review emails stop, and Reviews leaves your sidebar.",
  },
  deliveries: {
    tagline: "Your own riders take orders to customers.",
    about: [
      "For stores with their own riders. Every order going to an address becomes a delivery, and your Logistics Officers are told when one needs taking out.",
      "A rider takes it, goes out, and marks it delivered with a tap, a photo, or a code the customer gives them: you choose which for each store below. The office can do the same for a rider who never opens SalesCenta.",
      "Your customer gets an email when their order is on its way and when it's arrived.",
    ],
    adds: [
      "Deliveries in your sidebar, with what's waiting, out and done",
      "A Delivery panel on each order going to an address",
      "Alerts to your Logistics Officers when an order needs delivering",
      "On its way and delivered emails to your customers",
    ],
    open: { label: "Open Deliveries", href: "/deliveries" },
    whenOff:
      "New orders stop becoming deliveries, riders stop being alerted, and Deliveries leaves your sidebar. Deliveries already done stay on their orders.",
  },
  bought_by: {
    tagline: "Show how many customers bought a product.",
    about: [
      "Shows “Bought by 120+ customers” on a product’s page, beside its rating, so shoppers can see others have bought it.",
      "The number is real: every customer who paid for it, each counted once, rounded down. A sale at the till with no customer attached counts as one buyer. Cancelled, refunded and unpaid orders don’t count.",
      "It only shows once a product reaches the minimum you choose for its store below, so a product only two people have bought never looks unpopular. With more than one store, choose which of them show it.",
    ],
    adds: [
      "“Bought by 120+ customers” on product pages that reach your minimum",
    ],
    whenOff: "The line leaves your product pages.",
  },
  blog: {
    tagline: "Write posts for a blog on your website.",
    about: [
      "A simple editor for posts that appear on a blog page on your website: a launch, a how-to, a story from behind the scenes.",
      "Good for search, and for customers who want more than a product grid.",
    ],
    adds: [
      "Blog posts in your sidebar, to write and publish",
      "A blog page on your website",
    ],
    open: { label: "Open Blog posts", href: "/content/blog" },
    whenOff: "Blog posts leaves your sidebar.",
  },
  barcodes: {
    tagline: "Scan products instead of typing.",
    about: [
      "Every new product variant gets its own barcode, printable from its page.",
      "Scan one to bring up that variant, count what's on the shelf, or change a quantity in seconds. Built for anyone doing stock takes by hand.",
    ],
    adds: [
      "A barcode on each new product variant",
      "Barcode printing from your products",
    ],
    open: { label: "Open Products", href: "/products" },
    whenOff: "New variants stop getting barcodes and printing is hidden.",
  },
};

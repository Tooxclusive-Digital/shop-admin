/**
 * A card's top edge by what kind of section it is, the same on every page
 * (products, collections, bundles, orders, customers, quotes…), like the
 * stage colours on the Follow-ups board. A Pricing card is green wherever
 * it appears; an SEO card is always pink. Written out in full so Tailwind
 * keeps them. 500 shades hold up on the light and the dark theme alike.
 */
export const EDGE = {
  /** Name, status, the basics. */
  details: "border-t-[3px] border-t-sky-500",
  /** Descriptions and written content. */
  content: "border-t-[3px] border-t-indigo-500",
  /** Photos, video, images. */
  media: "border-t-[3px] border-t-violet-500",
  /** Specifications, dimensions, attributes. */
  specs: "border-t-[3px] border-t-cyan-500",
  /** Search and sharing. */
  seo: "border-t-[3px] border-t-pink-500",
  /** Where it's sold or shown: channels, visibility. */
  channels: "border-t-[3px] border-t-teal-500",
  /** Collections, categories, type, parents. */
  organise: "border-t-[3px] border-t-orange-500",
  /** Linked products: upsells, cross-sells, bundles. */
  links: "border-t-[3px] border-t-lime-500",
  /** Prices, payments, balances, credit. */
  money: "border-t-[3px] border-t-emerald-500",
  /** Items and stock. */
  stock: "border-t-[3px] border-t-amber-500",
  /** Customers and people. */
  people: "border-t-[3px] border-t-fuchsia-500",
  /** Addresses and delivery. */
  delivery: "border-t-[3px] border-t-yellow-500",
  /** What happened: audit, activity. */
  history: "border-t-[3px] border-t-slate-400",
} as const;

export type SectionKind = keyof typeof EDGE;

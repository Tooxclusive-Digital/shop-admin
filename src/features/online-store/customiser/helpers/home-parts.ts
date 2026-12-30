/* eslint-disable @typescript-eslint/no-explicit-any */
import { BOOKING_SECTION_TYPES } from "../editor/booking-sections-board";
import { themeDraws } from "../editor/theme-parts";

/**
 * The parts of the home page, in the shop owner's words. Several saved
 * sections can share one editor: the three product rows, or a category row
 * and its grid.
 */

const NAMES: Record<string, string> = {
  topCategories: "Shop by category",
  productCategoryGrid: "Shop by category",
  categoryShowcase: "Products from a category",
  productTabs: "Products in tabs",
  latestProducts: "New arrivals",
  onSaleProducts: "On sale",
  bestSellersProducts: "Best sellers",
  featureShowcase: "Photo and words",
  testimonials: "What customers say",
  featuredServices: "Services and prices",
  happyCustomers: "Happy customers",
  brandCarousel: "Brands",
  featuredProduct: "One product",
  pricingCards: "Prices",
  intro: "A few words about you",
  servicesMenu: "Services and prices",
  getTheLook: "Get the look",
  team: "Your team",
  workGallery: "Your work",
  visit: "Find us",
  policies: "Before you come",
  shopTheLook: "Shop the look",
  textColumns: "Words side by side",
  shopByPrice: "Shop by price",
  bedSizeSection: "Bed size",
  bedLayersSection: "Bed layers",
  beddingSetsSection: "Bedding sets",
  mattressPairSection: "Mattresses",
  towelWallSection: "Towels",
  roomTilesSection: "Rest of the room",
  homeStoresSection: "Stores",
  categoryBrowserSection: "Categories with photos",
  editorialStorySection: "Your story",
  trustPressSection: "What people say",
  colorSwatchSection: "Shop by colour",
  fabricGuideTeaserSection: "Fabric guide",
  fabricBrowserSection: "Shop by fabric",
  blogTeaserSection: "From your blog",
  localGallery: "Photos of your work",
  shopCollection: "Products from a category",
};

export const HERO = "hero";
export const HERO_NAME = "Main banner";

const PRODUCT_ROWS = "productRows";
const ROW_TYPES = [
  "latestProducts",
  "onSaleProducts",
  "bestSellersProducts",
  "productTabs",
];
const CATEGORY_TYPES = ["topCategories", "productCategoryGrid"];

/** Types whose words and photos can be changed here. */
const EDITABLE = new Set([
  ...CATEGORY_TYPES,
  ...ROW_TYPES,
  ...BOOKING_SECTION_TYPES,
  "categoryShowcase",
  "featuredServices",
  "featureShowcase",
  "testimonials",
  "shopTheLook",
  "textColumns",
  "shopByPrice",
  "bedSizeSection",
  "bedLayersSection",
  "beddingSetsSection",
  "mattressPairSection",
  "towelWallSection",
  "roomTilesSection",
  "homeStoresSection",
]);

export const isEditable = (type: string) => EDITABLE.has(type);

/** Which editor a type opens. */
export function groupOf(type: string): string {
  if (ROW_TYPES.includes(type)) return PRODUCT_ROWS;
  if (CATEGORY_TYPES.includes(type)) return "topCategories";
  return type;
}

/** A type a group's editor holds. */
export const sectionTypeOf = (group: string) =>
  group === PRODUCT_ROWS ? ROW_TYPES[0] : group;

export function nameOf(type: string): string {
  return (
    NAMES[type] ??
    type
      .replace(/Section$/, "")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/^./, (c) => c.toUpperCase())
  );
}

export const groupName = (group: string) =>
  group === HERO
    ? HERO_NAME
    : group === PRODUCT_ROWS
      ? "Rows of products"
      : nameOf(group);

/** As the shop names a section on its page. */
export const partOf = (index: number, type: string) => `home:${index}:${type}`;

export type HomeRow = {
  /** Stable while it moves, so the row slides. */
  key: string;
  index: number;
  type: string;
  part: string;
  name: string;
  /** Its own heading, to tell two of a kind apart. */
  title: string;
  shown: boolean;
};

const isOn = (s: any) => s?.enabled !== false;

/** Not set up yet, so showing it would put nothing on the page. */
export function needsSetup(section: any): boolean {
  switch (section?.type) {
    case "featureShowcase":
      return !section.image?.src;
    case "testimonials":
      return !section.items?.length;
    case "textColumns":
      return !section.items?.some((i: any) => i?.title || i?.text);
    case "intro":
      return !section.text?.trim();
    case "shopTheLook":
      return !section.image?.src || !section.items?.length;
    case "getTheLook":
      return !section.serviceSlug || !section.items?.length;
    default:
      return false;
  }
}

/** Every section this shop can show, in the saved order. */
export function homeRows(
  sections: any[],
  themeKey: string | null | undefined,
  bookingsEnabled: boolean,
): HomeRow[] {
  const on = (type: string) =>
    sections.some((s) => s?.type === type && isOn(s));
  // Two ways of showing the same thing: the one not in use isn't a part of
  // the page to bring back, it is a choice inside the other.
  const unused = new Set<string>(
    on("productTabs") ? ROW_TYPES.slice(0, 3) : ["productTabs"],
  );
  unused.add(
    on("productCategoryGrid") ? "topCategories" : "productCategoryGrid",
  );

  const seen = new Map<string, number>();
  return sections.flatMap((s, index) => {
    const type: string | undefined = s?.type;
    if (!type || !themeDraws(type, themeKey)) return [];
    if (!bookingsEnabled && BOOKING_SECTION_TYPES.has(type)) return [];
    const shown = isOn(s);
    if (!shown && unused.has(type)) return [];
    const n = seen.get(type) ?? 0;
    seen.set(type, n + 1);
    const name = nameOf(type);
    const title: string = s.title || s.content?.title || s.label || "";
    return [
      {
        key: s.id ? `${type}:${s.id}` : `${type}#${n}`,
        index,
        type,
        part: partOf(index, type),
        name,
        title: title !== name ? title : "",
        shown,
      },
    ];
  });
}

/** What can be added to the page, and what each one is for. */
export function addable(
  sections: any[],
  themeKey: string | null | undefined,
  bookingsEnabled: boolean,
): { group: string; hint: string }[] {
  const has = (type: string) => sections.some((s) => s?.type === type);
  const all: { group: string; hint: string; ok?: boolean }[] = [
    { group: "featureShowcase", hint: "Your story, a collection or an offer" },
    {
      group: "categoryShowcase",
      hint: "Pick a category and show its products",
    },
    {
      group: "testimonials",
      hint: "Kind words from people who bought from you",
      ok: !has("testimonials"),
    },
    { group: "textColumns", hint: "Two or three short notes in a row" },
    { group: "shopTheLook", hint: "A photo with the products in it" },
    {
      group: "getTheLook",
      hint: "Products that go with a service",
      ok: bookingsEnabled,
    },
    { group: "shopByPrice", hint: "Products grouped by what they cost" },
    {
      group: "featuredServices",
      hint: "A few services with their prices",
      ok: bookingsEnabled && !has("servicesMenu") && !has("featuredServices"),
    },
  ];
  return all.filter(
    (a) =>
      a.ok !== false &&
      themeDraws(a.group, themeKey) &&
      !(
        ["textColumns", "getTheLook", "shopByPrice"].includes(a.group) &&
        has(a.group)
      ),
  );
}

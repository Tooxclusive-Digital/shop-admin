export type NavItemLike = { label: string; href: string };

/**
 * Home, Shop, About, Contact and Blog are managed elsewhere — Home is
 * always shown, and the other four are toggled by the headerMenu
 * switches. Merchants can add and remove their own items around them,
 * but can't rename or delete these.
 *
 * The matching mirrors the storefront's own filter
 * (emphasizesAlwaysShowOrAllowed in site-header.tsx): it's tolerant of
 * href variants like /about-us because stores differ, and matching on
 * label alone would break the moment a label changed.
 *
 * One deliberate divergence: the storefront also counts any
 * /collections* href as "Shop" so it renders unconditionally. Copying
 * that here would mark every custom collection link as a built-in and
 * make it undeletable, so /collections is excluded below.
 */
export function isBuiltInNavItem(item: NavItemLike): boolean {
  const label = (item.label ?? "").trim().toLowerCase();
  const href = (item.href ?? "").trim().toLowerCase();

  const isHome = label === "home" || href === "/";
  const isShop =
    label === "shop" ||
    href === "/shop" ||
    href.startsWith("/shop/") ||
    href.startsWith("/products");
  const isBlog = label === "blog" || href === "/blog" || href.startsWith("/blog/");
  const isContact =
    label === "contact" ||
    href === "/contact" ||
    href.startsWith("/contact") ||
    href.includes("/contact-");
  const isAbout =
    label === "about" ||
    label === "about us" ||
    href === "/about" ||
    href === "/about-us" ||
    href.startsWith("/about");

  return isHome || isShop || isBlog || isContact || isAbout;
}

/**
 * Categories with children render as "hubs" on the storefront and live
 * at a different route — see getCategoryHref in the client. The admin
 * list endpoint doesn't return isHub, but it does return parentId for
 * every category, so a category is a hub exactly when some other
 * category claims it as a parent.
 */
export function collectionHref(
  category: { id: string; slug: string },
  all: { parentId: string | null }[],
): string {
  const isHub = all.some((c) => c.parentId === category.id);

  return isHub
    ? `/collections/hubs/${category.slug}`
    : `/collections/${category.slug}`;
}

/**
 * Mirrors the storefront's own visibility rule
 * (emphasizesAlwaysShowOrAllowed): Home always renders, the four
 * optional pages (Shop, About, Contact, Blog) follow their headerMenu
 * toggles, and anything else — i.e. the merchant's own links — always
 * renders.
 */
export function isNavItemVisible(
  item: NavItemLike,
  flags?: {
    shop?: boolean;
    about?: boolean;
    contact?: boolean;
    blog?: boolean;
  },
): boolean {
  if (!flags) return true;

  const label = (item.label ?? "").trim().toLowerCase();
  const href = (item.href ?? "").trim().toLowerCase();

  const isShop =
    label === "shop" ||
    href === "/shop" ||
    href.startsWith("/shop/") ||
    href.startsWith("/products");
  if (isShop) {
    return flags.shop !== false;
  }
  if (label === "blog" || href === "/blog" || href.startsWith("/blog/")) {
    return flags.blog !== false;
  }
  if (
    label === "contact" ||
    href === "/contact" ||
    href.startsWith("/contact") ||
    href.includes("/contact-")
  ) {
    return flags.contact !== false;
  }
  if (
    label === "about" ||
    label === "about us" ||
    href === "/about" ||
    href === "/about-us" ||
    href.startsWith("/about")
  ) {
    return flags.about !== false;
  }

  return true;
}

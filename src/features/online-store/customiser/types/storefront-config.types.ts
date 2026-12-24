import type { Announcement } from "../announcements/announcements";

export type ThemeMode = {
  default: "light" | "dark";
  strategy: "class" | "media";
  darkClass?: string;
};

export type ThemeFonts = {
  mono: string;
  sans: string;
  heading: string;
};

export type ThemeAssets = {
  logoUrl: string;
};

export type ThemeColors = {
  light: {
    primary: string;
    secondary: string;
    background: string;
    foreground: string;
    primaryForeground: string;
    secondaryForeground: string;
    accent?: string;
    accentForeground?: string;
  };
  dark: {
    primary: string;
    background: string;
    foreground: string;
    primaryForeground: string;
  };
};

export type ThemeRadius = {
  base: string;
};

export type ThemeComponents = {
  card: { radius: "none" | "sm" | "md" | "lg" | "xl" | "2xl" | string };
  button: { radius: "none" | "sm" | "md" | "lg" | "pill" | string };
};

export type ThemeConfig = {
  mode: ThemeMode;
  fonts: ThemeFonts;
  assets: ThemeAssets;
  colors: ThemeColors;
  radius: ThemeRadius;
  components: ThemeComponents;
};

export type SeoFavicon = {
  ico: string;
  png: string;
  svg: string;
  appleTouch: string;
};

export type SeoImage = {
  alt: string | null;
  url: string;
};

export type SeoConfig = {
  title: string;
  siteName: string;
  description: string;
  canonicalBaseUrl: string;
  favicon: SeoFavicon;
  ogImage: SeoImage;
};

export type HeaderNavIconToggles = {
  cart: boolean;
  quote: boolean;
  search: boolean;
  account: boolean;
  wishlist: boolean;
  /** The storefront's currency selector; on unless false. */
  currency?: boolean;
};

export type HeaderNavItem = {
  href: string;
  label: string;
};

export type HeaderNav = {
  enabled: boolean;
  icons: HeaderNavIconToggles;
  items: HeaderNavItem[];
  variant: "V1" | "V2" | string;
};

export type HeaderTopBarSlide = {
  text: string;
};

export type HeaderTopBar = {
  slides: HeaderTopBarSlide[];
  enabled: boolean;
  autoplay: {
    enabled: boolean;
    intervalMs: number;
  };
};

export type HeaderConfig = {
  nav: HeaderNav;
  topBar: HeaderTopBar;
};

export type FooterSocialPlatform =
  | "instagram"
  | "facebook"
  | "twitter"
  | "youtube"
  | "linkedin"
  | string;

export type FooterSocialLink = {
  href: string;
  platform: FooterSocialPlatform;
};

export type FooterColumnLink = {
  href: string;
  label: string;
};

export type FooterColumn = {
  title: string;
  links: FooterColumnLink[];
};

export type FooterContacts = {
  title: string;
  lines: string[];
};

export type WhatsappAgent = {
  name: string;
  role: string;
  phone: string;
  prefill: string;
};

export type FooterWhatsapp = {
  note: string;
  intro: string;
  title: string;
  agents: WhatsappAgent[];
  enabled: boolean;
  position: "bottom-right" | "bottom-left" | string;
};

export type PaymentMethod =
  | "visa"
  | "verve"
  | "mastercard"
  | "bank_transfer"
  | string;

export type FooterBottomBar = {
  leftText: string;
  rightText: string | null;
  payments: {
    enabled: boolean;
    methods: Record<PaymentMethod, boolean>;
  };
};

export type FooterNewsletter = {
  title: string;
  enabled: boolean;
  ctaLabel: string;
  description: string;
  placeholder: string;
};

export type FooterBrand = {
  blurb: string;
  logoUrl: string;
};

export type FooterConfig = {
  brand: FooterBrand;
  social: FooterSocialLink[];
  columns: FooterColumn[];
  variant: "V1" | "V2" | string;
  contacts: FooterContacts;
  whatsapp: FooterWhatsapp;
  bottomBar: FooterBottomBar;
  newsletter: FooterNewsletter;
};

/* ---------- UI config ---------- */

export type UiHeaderMenu = {
  about: boolean;
  contact: boolean;
  blog: boolean;
};

export type UiAccountHeaderNav = {
  showRewardIcon: boolean;
  showWishlistIcon: boolean;
  showOurStoresIcon: boolean;
  /** Balogun's header (client: config/types/types.ts). */
  place?: { text?: string; href?: string };
  logoPlate?: boolean;
};

export type UiAccount = {
  headerNav: UiAccountHeaderNav;
};

export type UiPricing = {
  showPriceInDetails: "always" | "never" | "whenOnSale" | string;
};

export type UiProductRecommendations = {
  // The storefront renders STACKED or TABBED (see modave's
  // product-recommendation.tsx); "GRID" was never a case there.
  variant: "STACKED" | "TABBED" | string;
  defaultTab: "collection" | "related" | "recent" | string;
};

export type UiProductDetails = {
  context: "CART" | "PAGE" | string;
  variant: "V1" | "V2" | string;
  showInfoSections: boolean;
};

export type ProductNoteIcon =
  | "delivery"
  | "pickup"
  | "returns"
  | "payment"
  | "gift"
  | "info";

export type ProductNote = {
  icon?: ProductNoteIcon;
  title?: string;
  text?: string;
  href?: string;
};

/** What a shop adds to every product page. Read by Adire and Balogun. Mirrors the
 *  storefront's ProductPageExtrasV1. */
export type UiProductPage = {
  notes?: ProductNote[];
  askShop?: boolean;
  sizeGuide?: { image?: { src?: string; alt?: string }; text?: string };
  suggestionsTitle?: string;
  recentlyViewed?: boolean;
};

export type UiProduct = {
  page?: UiProductPage;
  galleryVariant: "V1" | "V2" | "V3" | string;
  productDetails: UiProductDetails;
  recommendations: UiProductRecommendations;
  productCardVariant: "HOVER_ACTIONS" | "DEFAULT" | string;
  showWishlistButton: boolean;
};

export type UiQuickView = {
  enabled: boolean;
  detailsVariant: "V1" | "V2" | string;
};

export type UiConfig = {
  account: UiAccount;
  pricing: UiPricing;
  product: UiProduct;
  quickView: UiQuickView;
  headerMenu: UiHeaderMenu;
  announcements?: Announcement[];
};

/* ---------- Pages ---------- */

export type PageSeo = {
  title: string;
  description?: string | null;
  keywords?: string[];
  ogImage?: SeoImage;
  collections?: Record<string, unknown>;
};

export type BlogPage = {
  version: number;
  listVariant: "V1" | "V2" | string;
  sections: unknown[];
  seo: PageSeo;
  post: {
    version: number;
    variant: "V1" | "V2" | string;
    ui: { showShare: boolean; showCoverImage: boolean };
  };
};

/** Hero headline size on the storefront; unset is "lg". */
export type HeroHeadingSize = "sm" | "md" | "lg" | "xl";
/** Hero subtext size on the storefront; unset is "md". */
export type HeroTextSize = "sm" | "md" | "lg";
/** Hero button: solid (default), solid with an arrow, or outline with no fill. */
export type HeroCtaStyle = "solid" | "arrow" | "outline";
/** Where the hero's text sits over the photo (modave/venam heroes). */
export type HeroAlign = "left" | "center" | "right";

export type HomeHero = {
  enabled: boolean;
  variant: "V1" | "V2" | string;
  image: { src: string; alt: string; mobileSrc?: string; mobileAlt?: string };
  layout: {
    align: "left" | "center" | "right" | string;
    headingSize?: HeroHeadingSize;
    textSize?: HeroTextSize;
    ctaStyle?: HeroCtaStyle;
  };
  overlay?: { className?: string };
  bottomStrip?: { enabled: boolean; text: string; className?: string };
  content: {
    eyebrow: string;
    heading: string;
    description: string;
    cta: { href: string; label: string };
  };
};

export type HomeSectionTopCategories = {
  type: "topCategories";
  title: string;
  subtitle: string;
  categories: { src: string; alt: string; href: string }[];
};

export type HomeSectionProductTabs = {
  type: "productTabs";
  enabled: boolean;
  title: string;
  subtitle: string;
  tabs: { key: string; label: string; limit: number; windowDays?: number }[];
};

export type HomeSectionLatestProducts = {
  type: "latestProducts";
  enabled: boolean;
  title: string;
  subtitle: string;
  limit: number;
  categoryId?: string;
};

export type HomeSectionOnSaleProducts = {
  type: "onSaleProducts";
  enabled: boolean;
  title: string;
  subtitle: string;
  limit: number;
  layout?: { sectionClassName?: string };
};

export type HomeSectionBestSellersProducts = {
  type: "bestSellersProducts";
  enabled: boolean;
  title: string;
  subtitle: string;
  limit: number;
  windowDays?: number;
  layout?: { sectionClassName?: string };
};

export type HomeSection =
  | HomeSectionTopCategories
  | HomeSectionProductTabs
  | HomeSectionLatestProducts
  | HomeSectionOnSaleProducts
  | HomeSectionBestSellersProducts
  // Agency/bespoke section types (e.g. happyCustomers, brandCarousel) are
  // NOT modeled or editable here — they're hand-built per store and pass
  // through unedited. Two exceptions, edited by their boards with merges
  // that keep any hand-built fields: featureShowcase (ImageTextBoard) and
  // testimonials (TestimonialsBoard).
  | (Record<string, unknown> & { type: string });

export type HomePage = {
  hero: HomeHero;
  sections: HomeSection[];
};

export type AboutSectionAboutHero = {
  type: "aboutHero";
  enabled: boolean;
  layout: Record<string, unknown>;
  content: {
    title: string;
    description: string;
    cta?: { href: string; label: string };
  };
  background: {
    image: { src: string; alt: string; overlayClassName?: string };
  };
  overlay?: { className?: string };
};

export type AboutSectionAboutSplit = {
  type: "aboutSplit";
  enabled: boolean;
  layout: Record<string, unknown>;
  content: {
    title: string;
    paragraphs: string[];
    cta?: { href: string; label: string };
  };
  image: { src: string; alt: string };
  overlay?: { className?: string };
};

export type AboutPage = {
  version: number;
  seo: PageSeo;
  // Only sections[0] (aboutHero) and sections[1] (aboutSplit) are editable
  // in the merchant customiser (see about-editor.tsx). Any further sections
  // (aboutValues, aboutStatsSplit, aboutSuppliesScroller, brandGrid, etc.)
  // are agency-authored per store and intentionally have no editor UI —
  // AboutEditor must preserve them unmodified on save, not edit or drop them.
  sections: (
    | AboutSectionAboutHero
    | AboutSectionAboutSplit
    | Record<string, unknown>
  )[];
};

export type AccountLoginPage = {
  version: number;
  seo: PageSeo;
  ui: { variant: "V1" | "V2" | string; content: Record<string, unknown> };
};

export type AccountRegisterPage = {
  version: number;
  seo: PageSeo;
  ui: { variant: "V1" | "V2" | string; content: Record<string, unknown> };
};

export type AccountDashboardPage = {
  version: number;
  seo: PageSeo;
  ui: {
    variant: "V1" | "V2" | string;
    userLabel: string;
    greetingLines: string[];
    nav: (
      | { href: string; label: string }
      | { label: string; action: string }
    )[];
  };
};

export type AccountPages = {
  login: AccountLoginPage;
  register: AccountRegisterPage;
  account: AccountDashboardPage;
};

export type AccountPage = {
  version: number;
  pages: AccountPages;
};

export type ContactPage = {
  version: number;
  seo: PageSeo;
  sections: Record<string, unknown>[];
};

export type ServicesPage = {
  version: number;
  seo: PageSeo;
  sections: Record<string, unknown>[];
};

export type CataloguePage = {
  version: number;
  seo: PageSeo;
  sections: unknown[];
};

export type CollectionsPage = {
  version: number;
  seo: PageSeo;
  ui: {
    exploreMoreColumns: number;
    afterContentExpandable: boolean;
    afterContentCollapsedHeightPx: number;
    /** A large photo now and then. On unless false, as are the next two. */
    largePhotos?: boolean;
    /** The bed theme: colours to pick from above the products. */
    colourRow?: boolean;
    /** The bed theme: other categories below the products. */
    nearby?: boolean;
  };
  /** The bed theme's page of everything it sells. */
  shop?: {
    /** Categories at the top of the shop, by slug. */
    departments?: Record<string, ShopDepartment>;
  };
  defaults: Record<string, unknown>;
};

export type ShopDepartment = {
  hidden?: boolean;
  /** Null puts the theme's own back. */
  photo?: { src: string; alt?: string } | null;
};

export type PagesConfig = {
  blog: BlogPage;
  home: HomePage;
  about: AboutPage;
  account: AccountPage;
  contact: ContactPage;
  services: ServicesPage;
  catalogue: CataloguePage;
  collections: CollectionsPage;
  // future pages
  [key: string]: unknown;
};

/* ---------- Root ---------- */

export type StoreInfo = {
  id: string;
  name: string;
  /** Currencies shoppers can view prices in, set in Store settings.
   *  Absent when the store offers none. */
  displayCurrencies?: Array<{ code: string; rate: number }>;
};

export type ResolvedStorefrontConfig = {
  version: number;
  store: StoreInfo;
  theme: ThemeConfig;
  ui: UiConfig;
  seo: SeoConfig;
  header: HeaderConfig;
  footer: FooterConfig;
  pages: PagesConfig;
  meta?: { themeKey?: string | null };
};

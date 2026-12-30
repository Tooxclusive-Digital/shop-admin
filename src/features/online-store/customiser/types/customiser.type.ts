import type {
  HeroAlign,
  HeroCtaStyle,
  HeroHeadingSize,
  HeroTextSize,
  UiProductPage,
} from "./storefront-config.types";
import type { AboutFeature } from "../editor/about-feature-icons";
import type { Announcement } from "../announcements/announcements";
import type { SavedProduct } from "../editor/product-field";
import type { ShopDepartment } from "./storefront-config.types";

/** Preview viewport width the merchant is checking their design against. */
export type PreviewBreakpoint = "desktop" | "tablet" | "mobile";

/** A hero slide after the first, as the editor holds it. */
export type HeroSlideDraft = {
  imageSrc: string;
  imageAlt: string;
  mobileSrc: string;
  heading: string;
  subtext: string;
  ctaLabel: string;
  ctaHref: string;
  /** The product in the photo. Adire names it on the photo and links to it. */
  product?: SavedProduct;
  /** The slide as saved, so fields the editor doesn't show survive. */
  raw?: unknown;
};

export type DraftState = {
  // Product page (PDP). Undefined means "not touched in this session" —
  // the editor falls back to the resolved config, so an untouched draft
  // never overwrites what the theme already sets.
  pdpGalleryVariant?: "V1" | "V2" | "V3";
  pdpShowInfoSections?: boolean;
  pdpRecommendationsVariant?: "STACKED" | "TABBED";
  /** What the shop adds to every product page (Adire and Balogun): only
   *  the parts touched in this session, over what is saved. */
  productPage?: UiProductPage;
  /** lsahome's mattress pages: only what was touched, as `pages.product`
   *  saves it. */
  mattressPages?: Record<string, unknown>;
  /** Category page (Adire and lsahome). Undefined means not touched, as above. */
  categoryLargePhotos?: boolean;
  categoryColourRow?: boolean;
  categoryNearby?: boolean;
  /** lsahome's shop page, by category: only what was touched. */
  shopDepartments?: Record<string, ShopDepartment>;

  // existing
  logoUrl: string;
  primaryColor: string;
  /** Balogun: the bright second colour, behind the band and on the badges. */
  accentColor: string;
  /** Balogun: a short line in the header, "Deliver to Lagos". */
  headerPlace: { text: string; href: string };
  /** Balogun: a light background behind the logo, on the coloured header. */
  headerLogoPlate: boolean;
  wishlistEnabled: boolean;
  currencySelectorEnabled: boolean;
  announcementEnabled: boolean;
  announcementText: string;

  // Announcements (popups and dated top bar messages): the whole list,
  // saved as ui.announcements, and the one open in the editor, which the
  // preview shows.
  announcements?: Announcement[];
  announcementOpenId?: string | null;

  heroEnabled: boolean;
  heroHeading: string;
  heroSubtext: string;
  heroImageSrc: string;
  heroImageAlt: string;
  // Optional — shown instead of heroImageSrc on small screens (a portrait
  // crop usually reads better than a wide desktop banner on mobile).
  // Falls back to heroImageSrc when unset, so this is purely additive.
  heroImageMobileSrc?: string;
  heroImageMobileAlt?: string;

  // Slideshow (modave/venam's hero). The hero* fields above are the first
  // slide; these are the ones after it. One slide saves as the still
  // hero (V2), two or more as the slideshow (V3).
  heroExtraSlides?: HeroSlideDraft[];
  /** The first slide as saved, so fields the editor doesn't show (an
   * eyebrow) survive a save. */
  heroFirstSlideRaw?: unknown;
  /** The first slide's product (Adire). */
  heroProduct?: SavedProduct;
  /** Balogun: what stands beside the words. Unset on other themes, whose
   *  heroes don't have it. */
  heroBand?: { show: "products" | "photos"; products: SavedProduct[] };
  heroAutoplay?: boolean;
  heroIntervalMs?: number;
  /** Only V2/V3 heroes can become a slideshow; other themes' heroes
   * (andrea's, lsahome's, the video one) keep a single image. */
  heroSlidesSupported?: boolean;
  /** Its banners are saved as photos that carry their own words (V5). */
  heroPictures?: boolean;
  /** The slide open in the editor, which the preview shows. */
  heroActiveSlide?: number;

  footerBlurb: string;
  footerNewsletterEnabled?: boolean;
  footerWhatsappEnabled?: boolean;
  footerWhatsappPhone?: string;

  footerFacebookHref?: string;
  footerInstagramHref?: string;
  footerTwitterHref?: string;
  footerLinkedinHref?: string;
  footerYoutubeHref?: string;

  footerContactsTitle?: string;
  footerContactsLines?: string[];

  seoTitle: string;
  seoDescription: string;

  headerMenu: {
    about: boolean;
    contact: boolean;
    blog: boolean;
    shop: boolean;
  };

  heroBottomStripEnabled: boolean;
  heroBottomStripText: string;
  heroCtaLabel: string;
  heroCtaHref: string;
  // Unset keeps the storefront's own size and the solid button.
  heroHeadingSize?: HeroHeadingSize;
  heroTextSize?: HeroTextSize;
  heroCtaStyle?: HeroCtaStyle;
  /** modave/venam heroes only; others place their text themselves. */
  heroAlign?: HeroAlign;
  /** Asiko's hero: which side the photo sits on. */
  heroImageSide?: "left" | "right";

  /* ---------------- NEW: About (MVP) ---------------- */

  // About Hero section (index 0)
  aboutHero0Title: string;
  aboutHero0Description: string;
  aboutHero0BgSrc: string;
  aboutHero0BgAlt: string;

  // About Split section (index 1)
  aboutSplit1Title: string;
  aboutSplit1Paragraph1: string;
  aboutSplit1Paragraph2: string;
  aboutSplit1Paragraph3: string;
  aboutSplit1CtaLabel: string;
  aboutSplit1CtaHref: string;
  aboutSplit1ImgSrc: string;
  aboutSplit1ImgAlt: string;
  // "features" style: a caption over the image and icon-and-text items.
  aboutSplit1Variant?: "text" | "features";
  aboutSplit1Caption?: string;
  aboutSplit1Features?: AboutFeature[];

  // About Hero section (index 2)
  aboutHero2Title: string;
  aboutHero2Description: string;
  aboutHero2CtaLabel: string;
  aboutHero2CtaHref: string;
  aboutHero2BgSrc: string;
  aboutHero2BgAlt: string;

  // SEO

  seoFaviconIco?: string;
  seoFaviconPng?: string;
  seoFaviconSvg?: string;
  seoFaviconAppleTouch?: string;

  seoOgImageUrl?: string;
  seoOgImageAlt?: string;

  // Contact
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  contactInstagram: string;

  // Contact Hero section (index 0)
  contactHero0Title: string;
  contactHero0Description: string;
  contactHero0BgSrc: string;
  contactHero0BgAlt: string;

  /**
   * Booking Terms & Conditions body, as one HTML blob
   * (pages.services.bookingTerms.html). Shown by the storefront's booking
   * terms modal and its /pages/booking-tos page.
   *
   * Use the {{storeName}} token where the merchant's name should appear —
   * the storefront substitutes store.name at render time, so the same terms
   * work for any merchant on the theme.
   */
  bookingTermsHtml: string;

  // Services Hero section (index 0)
  servicesHero0Title: string;
  servicesHero0Description: string;
  servicesHero0BgSrc: string;
  servicesHero0BgAlt: string;

  /**
   * Id of the field currently focused in the editor (e.g. "hero.heading").
   * Preview components use this to highlight the matching element so
   * merchants can see exactly what they're editing. Null when nothing
   * is focused. Not persisted/saved — UI-only state living in the draft.
   */
  focusedField?: string | null;

  /**
   * Preview-only sample images for "Shop by category" when a merchant has
   * no real categories yet. The live storefront always fetches real
   * categories itself — these are never saved to the store's config, they
   * only exist so the customiser preview doesn't look empty.
   */
  topCategoriesDemoImages?: (string | null)[];

  /**
   * Live in-progress edits for pages.home.sections entries, keyed by
   * section `type` (e.g. "latestProducts"). Lets the preview reflect
   * toggles/text edits immediately, the same way hero fields do, without
   * waiting for a save round-trip. Only set for sections currently being
   * edited; the preview falls back to the resolved (saved) section
   * otherwise.
   */
  homeSectionsDraft?: Record<
    string,
    { enabled?: boolean; title?: string; subtitle?: string; limit?: number }
  >;

  /**
   * Full local override of pages.home.sections, used for structural edits
   * (reordering, toggling category rail/grid, toggling product rails/tabs)
   * that add/remove/reorder entries rather than patch a single section's
   * fields. Set immediately on edit so the preview reflects the new
   * structure without waiting on the autosave round-trip; cleared once the
   * resolved config catches up post-save.
   */
  homeSectionsOverride?: Record<string, unknown>[] | null;

  /**
   * Same idea as homeSectionsOverride, for header nav items: add / remove
   * / reorder are structural, so the preview needs the new array
   * immediately rather than waiting on autosave. Also takes precedence
   * over buildMenu(), which reconstructs the menu in a fixed order from
   * the headerMenu flags and would otherwise discard both reordering and
   * any custom collection links.
   */
  headerItemsOverride?: { label: string; href: string }[] | null;
};

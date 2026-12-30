/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import type { DraftState, HeroSlideDraft } from "../types/customiser.type";
import { isAdire, isBalogun } from "../editor/theme-parts";
import { isOwnPicture } from "../helpers/pictures";

type SocialPlatform =
  "facebook" | "instagram" | "twitter" | "linkedin" | "youtube";
type SocialLink = { platform: SocialPlatform; href: string };

function getSocialHref(social: any, platform: SocialPlatform) {
  const arr: SocialLink[] = Array.isArray(social) ? social : [];
  return arr.find((s) => s?.platform === platform)?.href ?? "";
}

const productOf = (saved: any) =>
  saved?.productSlug
    ? {
        productSlug: saved.productSlug,
        productName: saved.productName ?? "",
        productImage: saved.productImage ?? "",
      }
    : undefined;

/**
 * What stands beside the words in Balogun's band, by the storefront's own
 * rule (client: themes/balogun/home/hero.tsx): the merchant's choice, else
 * the products or photos the shop brought from another theme.
 */
function bandOf(hero: any, slides: any[]): DraftState["heroBand"] {
  const saved = hero?.band;
  const picked = (list: any) =>
    (Array.isArray(list) ? list : []).flatMap((p) => productOf(p) ?? []);
  if (saved?.show)
    return {
      show: saved.show === "photos" ? "photos" : "products",
      products: picked(saved.products),
    };
  const products = picked(slides);
  const photos =
    hero?.variant === "V3"
      ? slides.some((s) => isOwnPicture(s?.image?.src))
      : isOwnPicture(hero?.image?.src);
  return { show: !products.length && photos ? "photos" : "products", products };
}

/**
 * A saved slideshow slide as the editor holds it. A field the slide
 * leaves out falls back to the hero's own content, as on the storefront.
 */
function slideToDraft(slide: any, hero: any): HeroSlideDraft {
  return {
    product: productOf(slide),
    imageSrc: slide?.image?.src ?? "",
    imageAlt: slide?.image?.alt ?? "",
    mobileSrc: slide?.image?.mobileSrc ?? "",
    heading: slide?.content?.heading ?? hero?.content?.heading ?? "",
    subtext: slide?.content?.description ?? hero?.content?.description ?? "",
    ctaLabel: slide?.content?.cta?.label ?? hero?.content?.cta?.label ?? "",
    ctaHref: slide?.content?.cta?.href ?? hero?.content?.cta?.href ?? "",
    raw: slide,
  };
}

export function buildDraft(resolved: ResolvedStorefrontConfig): DraftState {
  const logoUrl = resolved?.theme?.assets?.logoUrl ?? "";
  const primaryColor = resolved?.theme?.colors?.light?.primary ?? "";
  const topBar = resolved?.header?.topBar;
  const hero = resolved?.pages?.home?.hero;
  const heroAny: any = hero;
  // The LSA design keeps its banners as photos that carry their own words.
  const heroPictures = heroAny?.variant === "V5" && !!heroAny?.images?.length;
  const heroSlides: any[] = heroPictures
    ? heroAny.images.map((image: any) => ({ image, content: image?.content }))
    : heroAny?.variant === "V3" && Array.isArray(heroAny?.slides)
      ? heroAny.slides
      : [];
  const themeKey = resolved?.meta?.themeKey;
  // Adire and Balogun show one set of words with all their photos, so a
  // later photo with none of its own has none, not a copy of the first's.
  const laterHero = isAdire(themeKey) || isBalogun(themeKey) ? null : heroAny;
  const headerNav = resolved?.ui?.account?.headerNav;
  // A slideshow's first slide fills the same fields a still hero does.
  const firstSlide = heroSlides[0]
    ? slideToDraft(heroSlides[0], heroAny)
    : null;
  const footer: any = resolved?.footer ?? {};
  const seo: any = resolved?.seo ?? {};
  const contact: any = resolved?.pages?.contact ?? {};
  const contactSections = Array.isArray(contact?.sections)
    ? contact.sections
    : [];
  const contactInfo = contactSections?.[1]?.info ?? {};
  const contactSocial = Array.isArray(contactInfo?.social)
    ? contactInfo.social
    : [];
  const cs0 = contactSections?.[0] ?? {};

  const services: any = resolved?.pages?.services ?? {};
  const servicesSections = Array.isArray(services?.sections)
    ? services.sections
    : [];
  const ss0 = servicesSections?.[0] ?? {};
  const bookingTermsHtml: string = services?.bookingTerms?.html ?? "";

  const aboutSections = Array.isArray(resolved?.pages?.about?.sections)
    ? ((resolved.pages.about.sections as any[]) ?? [])
    : [];

  const s0 = aboutSections?.[0] ?? {};
  const s1 = aboutSections?.[1] ?? {};
  const s2 = aboutSections?.[2] ?? {};

  const s1Paragraphs: string[] = Array.isArray(s1?.content?.paragraphs)
    ? s1.content.paragraphs
    : [];

  const social = footer?.social ?? [];

  return {
    // appearance
    logoUrl,
    primaryColor,
    accentColor: resolved?.theme?.colors?.light?.accent ?? "",
    headerPlace: {
      text: headerNav?.place?.text ?? "",
      href: headerNav?.place?.href ?? "",
    },
    headerLogoPlate: headerNav?.logoPlate !== false,

    // header
    wishlistEnabled: !!resolved?.header?.nav?.icons?.wishlist,
    // On unless the merchant switched it off, matching the storefront.
    currencySelectorEnabled: resolved?.header?.nav?.icons?.currency !== false,
    announcementEnabled: !!topBar?.enabled,
    announcementText: topBar?.slides?.[0]?.text ?? "",
    // shop defaults to true even for existing stores that saved a
    // headerMenu before this flag existed — preserves today's always-on
    // behavior for anyone who hasn't touched the new switch yet.
    headerMenu: {
      about: true,
      contact: true,
      blog: true,
      shop: true,
      ...((resolved as any)?.ui?.headerMenu ?? {}),
    },

    // homepage hero
    // Shown unless it is switched off, as the shop reads it.
    heroEnabled: !!hero && hero.enabled !== false,
    heroHeading: firstSlide?.heading ?? hero?.content?.heading ?? "",
    heroSubtext: firstSlide?.subtext ?? hero?.content?.description ?? "",
    heroImageSrc:
      firstSlide?.imageSrc ||
      // Balogun can go without a photo, so a stand-in would only be in the way.
      (isBalogun(themeKey) && !isOwnPicture(hero?.image?.src)
        ? ""
        : hero?.image?.src) ||
      "",
    heroImageAlt: firstSlide?.imageAlt || hero?.image?.alt || "",
    heroImageMobileSrc: firstSlide?.mobileSrc || hero?.image?.mobileSrc || "",
    heroImageMobileAlt:
      heroSlides[0]?.image?.mobileAlt ?? hero?.image?.mobileAlt ?? "",
    heroExtraSlides: heroSlides.slice(1).map((s) => slideToDraft(s, laterHero)),
    heroFirstSlideRaw: heroSlides[0],
    heroProduct: firstSlide?.product ?? productOf(heroAny?.image),
    heroBand: isBalogun(themeKey) ? bandOf(heroAny, heroSlides) : undefined,
    heroAutoplay: heroAny?.autoplay?.enabled ?? true,
    heroIntervalMs: heroAny?.autoplay?.intervalMs ?? 6000,
    heroPictures,
    heroSlidesSupported:
      heroPictures || heroAny?.variant === "V2" || heroAny?.variant === "V3",
    heroActiveSlide: 0,
    heroBottomStripEnabled: !!hero?.bottomStrip?.enabled,
    heroBottomStripText: hero?.bottomStrip?.text ?? "",
    heroCtaLabel: firstSlide?.ctaLabel ?? hero?.content?.cta?.label ?? "",
    heroCtaHref: firstSlide?.ctaHref || hero?.content?.cta?.href || "#",
    heroHeadingSize: hero?.layout?.headingSize,
    heroTextSize: hero?.layout?.textSize,
    heroCtaStyle: hero?.layout?.ctaStyle,
    heroAlign: (["left", "center", "right"] as const).find(
      (a) => a === (hero?.layout as any)?.align,
    ),
    heroImageSide: (["left", "right"] as const).find(
      (a) => a === (hero?.layout as any)?.imagePosition,
    ),

    // footer (legacy + new)
    footerBlurb: footer?.brand?.blurb ?? "",

    footerNewsletterEnabled: !!footer?.newsletter?.enabled,
    footerWhatsappEnabled: !!footer?.whatsapp?.enabled,
    footerWhatsappPhone: footer?.whatsapp?.agents?.[0]?.phone ?? "",

    footerFacebookHref: getSocialHref(social, "facebook"),
    footerInstagramHref: getSocialHref(social, "instagram"),
    footerTwitterHref: getSocialHref(social, "twitter"),
    footerLinkedinHref: getSocialHref(social, "linkedin"),
    footerYoutubeHref: getSocialHref(social, "youtube"),

    // seo (existing)
    seoTitle: seo?.title ?? "",
    seoDescription: seo?.description ?? "",

    // seo (new: favicon + OG)
    seoFaviconIco: seo?.favicon?.ico ?? "",
    seoFaviconPng: seo?.favicon?.png ?? "",
    seoFaviconSvg: seo?.favicon?.svg ?? "",
    seoFaviconAppleTouch: seo?.favicon?.appleTouch ?? "",

    seoOgImageUrl: seo?.ogImage?.url ?? "",
    seoOgImageAlt: seo?.ogImage?.alt ?? "",

    // ✅ About (index-based)
    aboutHero0Title: s0?.content?.title ?? "",
    aboutHero0Description: s0?.content?.description ?? "",
    aboutHero0BgSrc: s0?.background?.image?.src ?? "",
    aboutHero0BgAlt: s0?.background?.image?.alt ?? "",

    aboutSplit1Title: s1?.content?.title ?? "",
    aboutSplit1Paragraph1: s1Paragraphs?.[0] ?? "",
    aboutSplit1Paragraph2: s1Paragraphs?.[1] ?? "",
    aboutSplit1Paragraph3: s1Paragraphs?.[2] ?? "",
    aboutSplit1CtaLabel: s1?.content?.cta?.label ?? "",
    aboutSplit1CtaHref: s1?.content?.cta?.href ?? "",
    aboutSplit1ImgSrc: s1?.image?.src ?? "",
    aboutSplit1ImgAlt: s1?.image?.alt ?? "",
    aboutSplit1Variant:
      s1?.layout?.variant === "features" ? "features" : "text",
    aboutSplit1Caption: s1?.content?.caption ?? "",
    aboutSplit1Features: Array.isArray(s1?.content?.features)
      ? s1.content.features
      : [],

    aboutHero2Title: s2?.content?.title ?? "",
    aboutHero2Description: s2?.content?.description ?? "",
    aboutHero2CtaLabel: s2?.content?.cta?.label ?? "",
    aboutHero2CtaHref: s2?.content?.cta?.href ?? "",
    aboutHero2BgSrc: s2?.background?.image?.src ?? "",
    aboutHero2BgAlt: s2?.background?.image?.alt ?? "",

    // ✅ Contact
    contactPhone: contactInfo?.phone ?? "",
    contactEmail: contactInfo?.email ?? "",
    contactAddress: contactInfo?.address ?? "",
    contactInstagram: contactSocial?.[0]?.handle ?? "",

    // Contact Hero section (index 0)
    contactHero0Title: cs0?.content?.title ?? "",
    contactHero0Description: cs0?.content?.description ?? "",
    contactHero0BgSrc: cs0?.background?.image?.src ?? "",
    contactHero0BgAlt: cs0?.background?.image?.alt ?? "",

    // Services Hero section (index 0)
    bookingTermsHtml,

    servicesHero0Title: ss0?.content?.title ?? "",
    servicesHero0Description: ss0?.content?.description ?? "",
    servicesHero0BgSrc: ss0?.background?.image?.src ?? "",
    servicesHero0BgAlt: ss0?.background?.image?.alt ?? "",

    announcements: Array.isArray(resolved?.ui?.announcements)
      ? resolved.ui.announcements
      : [],
    announcementOpenId: null,
  } as DraftState;
}

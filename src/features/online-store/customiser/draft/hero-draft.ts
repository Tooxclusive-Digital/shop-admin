/* eslint-disable @typescript-eslint/no-explicit-any */
import { NO_PRODUCT } from "../editor/product-field";
import type { DraftState, HeroSlideDraft } from "../types/customiser.type";

export const EMPTY_SLIDE: HeroSlideDraft = {
  imageSrc: "",
  imageAlt: "",
  mobileSrc: "",
  heading: "",
  subtext: "",
  ctaLabel: "",
  ctaHref: "",
};

export const imageAlt = (index: number) =>
  index === 0 ? "Homepage hero image" : `Homepage hero image ${index + 1}`;

/** The hero* fields are the first slide; the rest live in heroExtraSlides. */
export function slidesOf(d: DraftState): HeroSlideDraft[] {
  return [
    {
      imageSrc: d.heroImageSrc,
      imageAlt: d.heroImageAlt,
      mobileSrc: d.heroImageMobileSrc ?? "",
      heading: d.heroHeading,
      subtext: d.heroSubtext,
      ctaLabel: d.heroCtaLabel,
      ctaHref: d.heroCtaHref,
      product: d.heroProduct,
      raw: d.heroFirstSlideRaw,
    },
    ...(d.heroExtraSlides ?? []),
  ];
}

export function withSlides(
  d: DraftState,
  slides: HeroSlideDraft[],
): DraftState {
  const [first = EMPTY_SLIDE, ...rest] = slides;
  return {
    ...d,
    heroImageSrc: first.imageSrc,
    heroImageAlt: first.imageAlt,
    heroImageMobileSrc: first.mobileSrc,
    heroImageMobileAlt: first.mobileSrc ? imageAlt(0) + " (mobile)" : "",
    heroHeading: first.heading,
    heroSubtext: first.subtext,
    heroCtaLabel: first.ctaLabel,
    heroCtaHref: first.ctaHref,
    heroFirstSlideRaw: first.raw,
    heroProduct: first.product,
    heroExtraSlides: rest,
  };
}

/** A slide as the storefront's slideshow reads it, keeping saved fields
 * the editor doesn't show (an eyebrow). */
function toSlide(s: HeroSlideDraft) {
  const raw = (s.raw ?? {}) as any;
  return {
    ...raw,
    ...(s.product ?? {}),
    image: {
      ...raw.image,
      src: s.imageSrc,
      alt: s.imageAlt,
      mobileSrc: s.mobileSrc,
    },
    content: {
      ...raw.content,
      heading: s.heading,
      description: s.subtext,
      cta: { label: s.ctaLabel, href: s.ctaHref },
    },
  };
}

/** A banner as the LSA design reads it: a photo with its words inside, and
 *  what the editor doesn't show (its label, where the words sit). */
function toPicture(s: HeroSlideDraft) {
  const { image, content } = toSlide(s);
  const changed = (s.raw as any)?.image?.src !== s.imageSrc;
  // A new photo takes the place of a video too.
  return { ...image, content, ...(changed ? { video: undefined } : {}) };
}

/**
 * The FULL hero payload, every time, so a partial update can't wipe other
 * fields. Where the theme's hero can be a slideshow, two or more slides
 * with an image save as the slideshow (V3) and fewer as the still hero
 * (V2); a slide still waiting for its image isn't sent, since the
 * storefront can't draw it.
 */
export function heroPayload(d: DraftState) {
  // Saves are merged, so taking the product off a photo (or moving another
  // photo first) has to say so. Themes without products never do.
  const product = slidesOf(d).some((s) => s.product)
    ? { ...NO_PRODUCT, ...d.heroProduct }
    : {};
  const base = {
    enabled: d.heroEnabled,
    content: {
      heading: d.heroHeading,
      description: d.heroSubtext,
      cta: { label: d.heroCtaLabel, href: d.heroCtaHref },
    },
    image: {
      src: d.heroImageSrc,
      alt: d.heroImageAlt,
      mobileSrc: d.heroImageMobileSrc ?? "",
      mobileAlt: d.heroImageMobileAlt ?? "",
      ...product,
    },
    ...(d.heroBand ? { band: d.heroBand } : {}),
    bottomStrip: {
      enabled: d.heroBottomStripEnabled,
      text: d.heroBottomStripText,
    },
    // Only the keys the merchant has set; the backend deep-merges, so
    // the theme's own layout (align, height) is kept.
    layout: {
      headingSize: d.heroHeadingSize,
      textSize: d.heroTextSize,
      ctaStyle: d.heroCtaStyle,
      // Other themes' heroes keep their own placement.
      align: d.heroSlidesSupported ? d.heroAlign : undefined,
      // Asiko's hero; unset keeps the theme's own side.
      imagePosition: d.heroImageSide,
    },
  };

  if (!d.heroSlidesSupported) return base;

  const ready = slidesOf(d).filter((s) => s.imageSrc);
  const autoplay = {
    enabled: d.heroAutoplay ?? true,
    intervalMs: d.heroIntervalMs ?? 6000,
  };

  if (d.heroPictures)
    return ready.length
      ? { ...base, variant: "V5", images: ready.map(toPicture), autoplay }
      : base;

  if (ready.length < 2) return { ...base, variant: "V2", slides: [] };

  const first = toSlide(ready[0]);
  return {
    ...base,
    variant: "V3",
    // The still hero's fields follow the first slide, so going back to
    // one slide shows it.
    content: { ...base.content, ...first.content },
    image: { ...base.image, ...first.image },
    slides: ready.map(toSlide),
    autoplay,
  };
}

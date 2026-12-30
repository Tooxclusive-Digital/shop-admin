/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppImage } from "@/shared/ui/app-image";
import * as React from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { fieldHighlightClass } from "../helpers/helpers";
import { isOwnPicture } from "../helpers/pictures";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import { BOOKING_SECTION_TYPES } from "../editor/booking-sections-board";
import { ProductThumb } from "@/features/marketing/campaigns/email-builder/ui/product-picker";
import { productLabel } from "../editor/product-field";
import {
  isAdire,
  isBookingTheme,
  isSuku,
  showsProductBesidePhoto,
  themeDraws,
} from "../editor/theme-parts";
import { BalogunBandPreview, ShopByPricePreview } from "./balogun-preview";
import { BookingHeroPreview } from "./booking-hero-preview";
import { BedHomePreview } from "./bed-home-preview";
import {
  AdireHeroPreview,
  CategoryNamesPreview,
  LookPreview,
  TextColumnsPreview,
} from "./adire-preview";
import type { DraftState, PreviewBreakpoint } from "../types/customiser.type";
import type {
  HeroCtaStyle,
  HeroHeadingSize,
  HeroTextSize,
} from "../types/storefront-config.types";

const GeneralPreview = ({
  section,
  draft,
  hero,
  homeSections = [],
  breakpoint = "desktop",
  themeKey,
}: {
  section: string;
  draft: any;
  hero: any;
  homeSections?: any[];
  breakpoint?: PreviewBreakpoint;
  themeKey?: string | null;
}) => {
  const adire = isAdire(themeKey);
  const booking = isBookingTheme(themeKey);
  // Balogun's band. The draft starts as what is saved, so it is right on
  // every tab.
  const band: DraftState["heroBand"] = draft?.heroBand;
  const phone = breakpoint === "mobile";
  const focusedField: string | null | undefined = draft?.focusedField;
  const { bookingsEnabled } = useBookingsEnabled();
  // These grids simulate the storefront at a chosen width, not the real
  // browser viewport — so column counts must key off `breakpoint`, not
  // Tailwind's `md:` (which reflects the actual window size).
  const categoryCols = breakpoint === "mobile" ? "grid-cols-2" : "grid-cols-5";
  const productCols = breakpoint === "mobile" ? "grid-cols-2" : "grid-cols-4";
  // Denser than the regular product grid — a category showcase's grid mode
  // is meant to feel like a compact "browse all" strip, not a full-size
  // product listing.
  const showcaseGridCols =
    breakpoint === "mobile" ? "grid-cols-3" : "grid-cols-4";
  // Reads what is being typed while Home is open, and what is saved
  // otherwise.
  const isHeroTab = section === "homepage";
  const isSectionsTab = isHeroTab;

  // A slideshow shows the slide open in the editor (its first slide when
  // saved), with a dot per slide.
  const draftSlides: any[] = isHeroTab
    ? [
        {
          heading: draft.heroHeading,
          subtext: draft.heroSubtext,
          imageSrc: draft.heroImageSrc,
          imageAlt: draft.heroImageAlt,
          ctaLabel: draft.heroCtaLabel,
          ctaHref: draft.heroCtaHref,
          product: draft.heroProduct,
        },
        ...(draft.heroExtraSlides ?? []),
      ]
    : [];
  const savedSlides: any[] =
    hero?.variant === "V3" && Array.isArray(hero?.slides) ? hero.slides : [];
  const slideCount = isHeroTab ? draftSlides.length : savedSlides.length;
  const activeSlideIndex = isHeroTab
    ? Math.min(draft.heroActiveSlide ?? 0, draftSlides.length - 1)
    : 0;
  const draftSlide = draftSlides[activeSlideIndex];
  const savedSlide = savedSlides[0];

  const previewHeroEnabled = isHeroTab ? draft.heroEnabled : !!hero?.enabled;
  const previewHeroHeading = isHeroTab
    ? draftSlide?.heading
    : (savedSlide?.content?.heading ?? hero?.content?.heading ?? "");
  const previewHeroSubtext = isHeroTab
    ? draftSlide?.subtext
    : (savedSlide?.content?.description ?? hero?.content?.description ?? "");
  const previewHeroImageSrc = isHeroTab
    ? draftSlide?.imageSrc
    : (savedSlide?.image?.src ?? hero?.image?.src);
  const previewHeroImageAlt = isHeroTab
    ? draftSlide?.imageAlt
    : (savedSlide?.image?.alt ?? hero?.image?.alt);

  const previewBottomStripEnabled = isHeroTab
    ? !!draft.heroBottomStripEnabled
    : !!hero?.bottomStrip?.enabled;

  const previewBottomStripText = isHeroTab
    ? (draft.heroBottomStripText ?? "")
    : (hero?.bottomStrip?.text ?? "");

  const previewHeroCtaLabel = isHeroTab
    ? draftSlide?.ctaLabel
    : (savedSlide?.content?.cta?.label ?? hero?.content?.cta?.label ?? "");

  const previewHeroCtaHref = isHeroTab
    ? draftSlide?.ctaHref
    : (savedSlide?.content?.cta?.href ?? hero?.content?.cta?.href ?? "#");

  // Text sizes and button style, scaled down like the rest of the preview.
  const previewHeadingSize: HeroHeadingSize =
    (isHeroTab ? draft.heroHeadingSize : hero?.layout?.headingSize) ?? "lg";
  const previewTextSize: HeroTextSize =
    (isHeroTab ? draft.heroTextSize : hero?.layout?.textSize) ?? "md";
  const previewCtaStyle: HeroCtaStyle =
    (isHeroTab ? draft.heroCtaStyle : hero?.layout?.ctaStyle) ?? "solid";
  const previewAlign: "left" | "center" | "right" =
    (isHeroTab ? draft.heroAlign : hero?.layout?.align) ?? "center";
  const alignText = {
    left: "text-left",
    center: "text-center",
    right: "text-right",
  }[previewAlign];
  const alignBox = {
    left: "justify-start",
    center: "justify-center",
    right: "justify-end",
  }[previewAlign];
  const alignItem = { left: "mr-auto", center: "mx-auto", right: "ml-auto" }[
    previewAlign
  ];
  const headingClass = (
    breakpoint === "mobile"
      ? { sm: "text-base", md: "text-lg", lg: "text-xl", xl: "text-2xl" }
      : { sm: "text-xl", md: "text-2xl", lg: "text-3xl", xl: "text-4xl" }
  )[previewHeadingSize];
  const subtextClass = (
    breakpoint === "mobile"
      ? { sm: "text-[11px]", md: "text-xs", lg: "text-sm" }
      : { sm: "text-xs", md: "text-sm", lg: "text-base" }
  )[previewTextSize];

  // Live edits from the sections editor (enable toggles, title/subtitle)
  // aren't saved until the merchant hits Save, but should still show up
  // here immediately — same as hero fields do — while on the Homepage tab.
  const sectionsDraft: Record<string, any> = isSectionsTab
    ? (draft?.homeSectionsDraft ?? {})
    : {};

  // The live storefront always fetches real categories itself — it never
  // reads `topCategories.categories`/`productCategoryGrid.categories` from
  // config. These slots are filled with preview-only demo images
  // (draft.topCategoriesDemoImages) so the section doesn't look empty
  // before the merchant has real categories.
  const topCategoryImages: (string | null)[] =
    draft?.topCategoriesDemoImages ?? [null, null, null, null, null];

  // Render strictly in array order — this is exactly the order the live
  // storefront renders sections in, so the preview reflects real structure
  // rather than a hardcoded layout. Only sections that are enabled (after
  // merging any unsaved editor draft) show up.
  const previewSections = homeSections
    .map((base: any) => {
      if (!base?.type || !themeDraws(base.type, themeKey)) return null;
      const withDraft = { ...base, ...sectionsDraft[base.type] };
      return withDraft.enabled !== false ? withDraft : null;
    })
    .filter((s: any): s is any => !!s);

  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <div>
        {/* Home hero */}
        {previewHeroEnabled && adire ? (
          <AdireHeroPreview
            photos={
              isHeroTab
                ? draftSlides.map((s, i) => ({
                    src: s.imageSrc,
                    product: s.product,
                    link: i > 0 ? s.ctaLabel : undefined,
                  }))
                : savedSlides.length
                  ? savedSlides.map((s, i) => ({
                      src: s?.image?.src,
                      product: s,
                      link: i > 0 ? s?.content?.cta?.label : undefined,
                    }))
                  : [{ src: hero?.image?.src, product: hero?.image }]
            }
            active={isHeroTab ? activeSlideIndex : undefined}
            heading={isHeroTab ? draft.heroHeading : hero?.content?.heading}
            subtext={isHeroTab ? draft.heroSubtext : hero?.content?.description}
            ctaLabel={
              isHeroTab ? draft.heroCtaLabel : hero?.content?.cta?.label
            }
            ctaStyle={previewCtaStyle}
            centred={
              (isHeroTab ? draft.heroAlign : hero?.layout?.align) === "center"
            }
            headingClass={headingClass}
            subtextClass={subtextClass}
            phone={phone}
            focusedField={focusedField}
          />
        ) : null}
        {previewHeroEnabled && band ? (
          <BalogunBandPreview
            heading={draft.heroHeading}
            subtext={draft.heroSubtext}
            ctaLabel={draft.heroCtaLabel}
            ctaStyle={previewCtaStyle}
            centred={draft.heroAlign === "center"}
            headingClass={headingClass}
            subtextClass={subtextClass}
            products={band.show === "products" ? band.products : undefined}
            photos={[
              draft.heroImageSrc,
              ...(draft.heroExtraSlides ?? []).map((s: any) => s.imageSrc),
            ].filter(isOwnPicture)}
            phone={phone}
            focusedField={focusedField}
          />
        ) : null}
        {previewHeroEnabled && booking ? (
          <BookingHeroPreview
            theme={isSuku(themeKey) ? "suku" : "asiko"}
            heading={previewHeroHeading}
            subtext={previewHeroSubtext}
            ctaLabel={previewHeroCtaLabel}
            ctaHref={previewHeroCtaHref}
            imageSrc={previewHeroImageSrc}
            imageAlt={previewHeroImageAlt}
            photoLeft={
              (isHeroTab
                ? draft.heroImageSide
                : hero?.layout?.imagePosition) === "left"
            }
            slideCount={slideCount}
            activeSlide={activeSlideIndex}
            headingClass={headingClass}
            phone={phone}
            focusedField={focusedField}
          />
        ) : null}
        {previewHeroEnabled && !adire && !band && !booking && (
          <div
            className={cn(
              "relative",
              isHeroTab && "ring-inset ring-2 ring-muted-foreground/30",
            )}
          >
            <div className="aspect-16/6 w-full bg-black/10 relative">
              {previewHeroImageSrc && (
                <AppImage
                  fill
                  sizes="900px"
                  src={previewHeroImageSrc}
                  alt={previewHeroImageAlt ?? "Hero"}
                  className="object-cover"
                />
              )}

              {/* Dark overlay for text contrast */}
              <div className="absolute inset-0 bg-black/10" />

              {/* Optional gradient (looks nicer) */}
              <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/40 to-black/20" />

              {slideCount > 1 ? (
                <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 gap-1.5">
                  {Array.from({ length: slideCount }, (_, i) => (
                    <span
                      key={i}
                      className={cn(
                        "size-1.5 rounded-full",
                        i === activeSlideIndex ? "bg-white" : "bg-white/50",
                      )}
                    />
                  ))}
                </div>
              ) : null}

              <div
                className={cn(
                  "absolute inset-0 flex items-center",
                  alignBox,
                  breakpoint === "mobile" ? "p-4" : "p-8",
                )}
              >
                <div
                  className={cn(
                    "text-white space-y-2 relative z-10",
                    alignText,
                    breakpoint === "mobile" ? "max-w-xs" : "max-w-xl",
                  )}
                >
                  <div
                    className={cn(
                      "font-semibold w-fit",
                      alignItem,
                      headingClass,
                      fieldHighlightClass(focusedField, "hero.heading"),
                    )}
                  >
                    {previewHeroHeading || "Headline"}
                  </div>

                  <div
                    className={cn(
                      "opacity-90 w-fit",
                      alignItem,
                      subtextClass,
                      fieldHighlightClass(focusedField, "hero.subtext"),
                    )}
                  >
                    {previewHeroSubtext || "Subtext"}
                  </div>

                  {previewHeroCtaLabel && (
                    <div className={cn("pt-4 flex", alignBox)}>
                      <a
                        href={previewHeroCtaHref || "#"}
                        className={cn(
                          "inline-flex items-center justify-center rounded-full font-medium",
                          breakpoint === "mobile"
                            ? "px-4 py-1.5 text-xs"
                            : "px-5 py-2 text-sm",
                          fieldHighlightClass(focusedField, "hero.cta"),
                          fieldHighlightClass(
                            focusedField,
                            "theme.primaryColor",
                          ),
                        )}
                        style={
                          previewCtaStyle === "outline"
                            ? {
                                backgroundColor: "transparent",
                                color: "#fff",
                                border: "2px solid #fff",
                              }
                            : {
                                backgroundColor: "hsl(var(--preview-primary))",
                                color: "hsl(var(--preview-primary-foreground))",
                              }
                        }
                        onClick={(e) => e.preventDefault()} // preview only
                      >
                        {previewHeroCtaLabel}
                        {previewCtaStyle === "arrow" ? (
                          <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                        ) : null}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {previewHeroCtaLabel && (
                <div className="pt-3">
                  <span
                    className="inline-block rounded-full px-5 py-2 text-sm font-medium"
                    style={{
                      backgroundColor: "hsl(var(--preview-primary))",
                      color: "hsl(var(--preview-primary-foreground))",
                    }}
                  >
                    {previewHeroCtaLabel}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {!booking && previewBottomStripEnabled && previewBottomStripText && (
          <div
            className={cn(
              "px-4 py-3 text-xs border-t text-center font-medium",
              isHeroTab && "ring-inset ring-2 ring-muted-foreground/30",
              fieldHighlightClass(focusedField, "hero.bottomStrip"),
            )}
            style={{
              backgroundColor: "hsl(var(--preview-primary))",
              color: "hsl(var(--preview-primary-foreground))",
            }}
          >
            {previewBottomStripText}
          </div>
        )}

        {/* Homepage sections — rendered in the same order as the live storefront */}
        <div
          className={cn(
            "px-4 py-6 space-y-8",
            // Same "you're editing this" affordance the hero gets on its
            // own tab, now that blocks are edited separately.
            isSectionsTab && "ring-inset ring-2 ring-muted-foreground/30",
          )}
        >
          {previewSections.map((s: any, i: number) => (
            <div key={`${s.type}-${i}`} className="space-y-3">
              {s.type === "topCategories" && adire && (
                <CategoryNamesPreview
                  title={s.title}
                  subtitle={s.subtitle}
                  phone={phone}
                />
              )}
              {s.type === "shopTheLook" && (
                <LookPreview section={s} stacked={phone} />
              )}
              {s.type === "textColumns" && (
                <TextColumnsPreview section={s} stacked={phone} />
              )}
              {s.type === "shopByPrice" && (
                <ShopByPricePreview section={s} productCols={productCols} />
              )}
              <BedHomePreview section={s} stacked={phone} />
              {s.type === "topCategories" && !adire && (
                <CategoryRailPreview
                  title={s.title}
                  subtitle={s.subtitle}
                  images={topCategoryImages}
                  cols={categoryCols}
                />
              )}
              {s.type === "productCategoryGrid" && (
                <CategoryGridPreview
                  title={s.title}
                  subtitle={s.subtitle}
                  images={topCategoryImages}
                  cols={categoryCols}
                />
              )}
              {s.type === "productTabs" && (
                <ProductTabsPreview section={s} productCols={productCols} />
              )}
              {(s.type === "latestProducts" ||
                s.type === "onSaleProducts" ||
                s.type === "bestSellersProducts") && (
                <ProductRailPreview section={s} productCols={productCols} />
              )}
              {s.type === "featureShowcase" && (
                <ImageTextPreview
                  section={
                    showsProductBesidePhoto(themeKey)
                      ? s
                      : { ...s, productSlug: undefined }
                  }
                  stacked={breakpoint === "mobile"}
                />
              )}
              {s.type === "testimonials" && (
                <TestimonialsPreview
                  section={s}
                  stacked={breakpoint === "mobile"}
                />
              )}
              {bookingsEnabled && BOOKING_SECTION_TYPES.has(s.type) && (
                <BookingSectionPreview
                  section={s}
                  stacked={breakpoint === "mobile"}
                />
              )}
              {s.type === "categoryShowcase" && (
                <ProductRailPreview
                  section={s}
                  productCols={
                    s.display === "grid" ? showcaseGridCols : productCols
                  }
                  isGrid={s.display === "grid"}
                />
              )}
            </div>
          ))}

          {previewSections.length === 0 && (
            <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
              No homepage sections configured yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GeneralPreview;

const RAIL_DEFAULT_TITLE: Record<string, string> = {
  latestProducts: "The Latest",
  onSaleProducts: "Deals & Discounts",
  bestSellersProducts: "Best Sellers",
};

function CategoryRailPreview({
  title,
  subtitle,
  images,
  cols,
}: {
  title?: string;
  subtitle?: string;
  images: (string | null)[];
  cols: string;
}) {
  return (
    <>
      <div className="flex items-end justify-between">
        <div>
          <div className="text-sm font-semibold">
            {title || "Shop by category"}
          </div>
          {subtitle && (
            <div className="text-xs text-muted-foreground">{subtitle}</div>
          )}
        </div>
        <div className="text-xs text-muted-foreground">View all</div>
      </div>

      <div className={cn("grid gap-3", cols)}>
        {images.map((src, idx) => (
          <div key={idx} className="rounded-xl border bg-white overflow-hidden">
            <div className="aspect-4/3 bg-muted relative">
              {src ? (
                <AppImage
                  fill
                  sizes="300px"
                  src={src}
                  alt=""
                  className="object-cover"
                />
              ) : (
                <SkeletonBlock />
              )}
            </div>
            <div className="p-2">
              <div className="text-xs font-medium truncate text-muted-foreground">
                Category
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="text-[12px] text-muted-foreground">
        Your real categories will show here automatically.
      </div>
    </>
  );
}

function CategoryGridPreview({
  title,
  subtitle,
  images,
  cols,
}: {
  title?: string;
  subtitle?: string;
  images: (string | null)[];
  cols: string;
}) {
  return (
    <>
      <div className="flex items-end justify-between">
        <div>
          <div className="text-sm font-semibold">
            {title || "Shop by category"}
          </div>
          {subtitle && (
            <div className="text-xs text-muted-foreground">{subtitle}</div>
          )}
        </div>
      </div>

      <div className={cn("grid gap-3", cols)}>
        {images.map((src, idx) => (
          <div
            key={idx}
            className="rounded-xl border bg-white overflow-hidden text-center"
          >
            <div className="aspect-square bg-muted relative">
              {src ? (
                <AppImage
                  fill
                  sizes="300px"
                  src={src}
                  alt=""
                  className="object-cover"
                />
              ) : (
                <SkeletonBlock />
              )}
            </div>
            <div className="p-2">
              <div className="text-xs font-medium truncate text-muted-foreground">
                Category
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="text-[12px] text-muted-foreground">
        Your real categories will show here automatically.
      </div>
    </>
  );
}

function ProductGrid({
  limit,
  cols,
  small = false,
}: {
  limit: number;
  cols: string;
  small?: boolean;
}) {
  return (
    <div className={cn("grid gap-3", cols)}>
      {Array.from({ length: Math.min(limit ?? 4, small ? 8 : 4) }).map(
        (_, idx) => (
          <div key={idx} className="rounded-xl border bg-white overflow-hidden">
            <div className="aspect-square bg-muted relative">
              <SkeletonBlock />
            </div>

            <div className={cn("space-y-2", small ? "p-2" : "p-3")}>
              <div className="h-3 w-4/5 rounded bg-muted animate-pulse" />
              {!small && (
                <div className="h-3 w-2/3 rounded bg-muted animate-pulse" />
              )}

              <div className="pt-1 flex items-center justify-between">
                <div className="h-3 w-16 rounded bg-muted animate-pulse" />
                {!small && (
                  <div className="h-8 w-20 rounded-full bg-muted animate-pulse" />
                )}
              </div>
            </div>
          </div>
        ),
      )}
    </div>
  );
}

function ProductRailPreview({
  section,
  productCols,
  isGrid = false,
}: {
  section: any;
  productCols: string;
  isGrid?: boolean;
}) {
  return (
    <>
      <div className="flex items-end justify-between">
        <div>
          <div className="text-sm font-semibold">
            {section.title || RAIL_DEFAULT_TITLE[section.type] || "Products"}
          </div>
          {section.subtitle && (
            <div className="text-xs text-muted-foreground">
              {section.subtitle}
            </div>
          )}
          <button
            type="button"
            className="mt-1 text-xs font-medium text-primary hover:underline"
          >
            See more
          </button>
        </div>

        {!isGrid && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="flex size-7 items-center justify-center rounded-full border bg-background/80 text-muted-foreground"
              aria-label="Scroll left"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              className="flex size-7 items-center justify-center rounded-full border bg-background/80 text-muted-foreground"
              aria-label="Scroll right"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        )}
      </div>

      <ProductGrid limit={section.limit} cols={productCols} small={isGrid} />
    </>
  );
}

function ProductTabsPreview({
  section,
  productCols,
}: {
  section: any;
  productCols: string;
}) {
  const tabs: { key: string; label: string; limit?: number }[] = Array.isArray(
    section.tabs,
  )
    ? section.tabs
    : [];
  const [activeKey, setActiveKey] = React.useState(tabs[0]?.key);
  const active = tabs.find((t) => t.key === activeKey) ?? tabs[0];

  return (
    <>
      <div className="flex items-end justify-between">
        <div>
          {section.title && (
            <div className="text-sm font-semibold">{section.title}</div>
          )}
          {section.subtitle && (
            <div className="text-xs text-muted-foreground">
              {section.subtitle}
            </div>
          )}
        </div>
      </div>

      {tabs.length > 0 && (
        <div className="flex justify-center gap-2 border-b">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveKey(tab.key)}
              className={cn(
                "px-2 pb-2 text-xs font-medium text-muted-foreground border-b-2 border-transparent",
                (active?.key ?? tabs[0]?.key) === tab.key &&
                  "border-foreground text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <ProductGrid limit={active?.limit ?? 6} cols={productCols} />
    </>
  );
}

/** An image & text section: photo on its side, heading, text, button. */
function ImageTextPreview({
  section,
  stacked,
}: {
  section: any;
  stacked: boolean;
}) {
  const content = section?.content ?? {};
  const right = section?.layout?.imagePosition === "right";
  return (
    <div
      className={cn(
        "grid items-center gap-4 rounded-xl border bg-white p-3",
        stacked ? "grid-cols-1" : "grid-cols-2",
      )}
    >
      <div
        className={cn(
          "relative aspect-square overflow-hidden rounded-lg bg-muted",
          right && !stacked && "order-2",
        )}
      >
        {section?.image?.src ? (
          <AppImage
            fill
            sizes="450px"
            src={section.image.src}
            alt=""
            className="object-cover"
          />
        ) : (
          <SkeletonBlock />
        )}
      </div>
      <div className="space-y-2">
        <div className="text-sm font-semibold">{content.title || "Title"}</div>
        {content.subtitle ? (
          <div className="text-xs text-muted-foreground">
            {content.subtitle}
          </div>
        ) : null}
        {(content.paragraphs ?? []).slice(0, 2).map((p: string, i: number) => (
          <div
            key={i}
            className="line-clamp-3 text-[12px] text-muted-foreground"
          >
            {p}
          </div>
        ))}
        {section?.productSlug ? (
          <div className="flex items-center gap-2 text-xs">
            <ProductThumb
              imageUrl={section.productImage}
              name={productLabel(section)}
            />
            {productLabel(section)}
          </div>
        ) : null}
        {content.cta?.label ? (
          <span
            className="inline-block rounded-full px-3 py-1 text-[12px] font-medium"
            style={{
              backgroundColor: "hsl(var(--preview-primary))",
              color: "hsl(var(--preview-primary-foreground))",
            }}
          >
            {content.cta.label}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** Testimonials: heading and the filled-in quotes as cards. */
function TestimonialsPreview({
  section,
  stacked,
}: {
  section: any;
  stacked: boolean;
}) {
  const items = (section?.items ?? []).filter((it: any) => it?.quote?.trim());
  const columns = stacked ? 1 : (section?.layout?.columns ?? 2);
  return (
    <>
      <div className="text-center">
        <div className="text-sm font-semibold">
          {section?.title || "What our customers say"}
        </div>
        {section?.subtitle ? (
          <div className="text-xs text-muted-foreground">
            {section.subtitle}
          </div>
        ) : null}
      </div>
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed p-4 text-center text-[12px] text-muted-foreground">
          Add a quote to show testimonials.
        </div>
      ) : (
        <div
          className={cn(
            "grid gap-3",
            columns === 1
              ? "grid-cols-1"
              : columns === 3
                ? "grid-cols-3"
                : "grid-cols-2",
          )}
        >
          {items.slice(0, 6).map((it: any, i: number) => (
            <div key={i} className="space-y-2 rounded-xl border bg-white p-3">
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={cn(
                      "h-3 w-3",
                      n <= (it.rating ?? 5)
                        ? "fill-amber-400 text-amber-400"
                        : "text-muted-foreground/40",
                    )}
                  />
                ))}
              </div>
              <div className="line-clamp-4 text-[12px]">“{it.quote}”</div>
              <div className="text-[12px] font-semibold">{it.name}</div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function SkeletonBlock() {
  return (
    <div className="absolute inset-0">
      {/* simple shimmer */}
      <div className="h-full w-full animate-pulse bg-linear-to-r from-muted via-muted/60 to-muted" />
    </div>
  );
}

// The booking themes' sections. Their content is mostly live (services,
// staff, address, hours from Bookings), so the preview sketches the shape
// and shows what the merchant wrote. Only with bookings on.

function SketchLine({ className }: { className?: string }) {
  return <div className={cn("h-2 rounded bg-muted", className)} />;
}

function BookingSectionPreview({
  section,
  stacked,
}: {
  section: any;
  stacked: boolean;
}) {
  const title = (fallback: string) => (
    <div className="text-sm font-semibold">{section?.title || fallback}</div>
  );

  switch (section?.type) {
    case "intro":
      return (
        <div className="space-y-2 py-2 text-center">
          <p className="mx-auto max-w-md text-sm leading-relaxed">
            {section.text || "Your statement"}
          </p>
          <div className="text-[12px] text-muted-foreground">
            Open today · your area
            {section.facts?.[0] ? ` · ${section.facts[0]}` : ""}
          </div>
        </div>
      );
    case "servicesMenu":
      return (
        <div className="space-y-3">
          {title("Services")}
          <div
            className={cn(
              "grid gap-4",
              stacked ? "grid-cols-1" : "grid-cols-2",
            )}
          >
            {[0, 1].map((col) => (
              <div key={col} className="space-y-2.5">
                <SketchLine className="w-16" />
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex items-center gap-2">
                    <SketchLine className="w-24" />
                    <div className="flex-1 border-b border-dotted border-muted-foreground/40" />
                    <SketchLine className="w-10" />
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="text-[12px] text-muted-foreground">
            Your services and prices from Bookings
          </div>
        </div>
      );
    case "getTheLook": {
      const items: any[] = Array.isArray(section.items) ? section.items : [];
      return (
        <div
          className={cn(
            "-mx-4 grid bg-muted/50",
            stacked ? "grid-cols-1" : "grid-cols-2",
          )}
        >
          <div className="relative min-h-56 overflow-hidden bg-muted">
            {section.image?.src ? (
              <AppImage
                fill
                sizes="450px"
                src={section.image.src}
                alt=""
                className="object-cover object-[50%_25%]"
              />
            ) : (
              <div className="grid h-full place-items-center p-4 text-center text-[12px] text-muted-foreground">
                Your service&rsquo;s photo
              </div>
            )}
          </div>
          <div className="space-y-2 self-center p-4">
            {title("Get the look")}
            {section.subtitle ? (
              <p className="text-xs">{section.subtitle}</p>
            ) : null}
            <div className="bg-background px-3 py-2 text-xs font-medium">
              {section.serviceSlug
                ? productLabel({ productSlug: section.serviceSlug })
                : "Choose a service"}
            </div>
            {items.map((it) => (
              <div
                key={it.productSlug}
                className="flex items-center gap-2.5 border-t pt-2"
              >
                <div className="relative size-8 shrink-0 overflow-hidden bg-muted">
                  {it.productImage ? (
                    <AppImage
                      fill
                      sizes="32px"
                      src={it.productImage}
                      alt=""
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium">
                    {productLabel(it)}
                  </div>
                  {it.note ? (
                    <div className="truncate text-[12px] text-muted-foreground">
                      {it.note}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            {items.length ? null : (
              <div className="text-[12px] text-muted-foreground">
                Add the products that go with it.
              </div>
            )}
          </div>
        </div>
      );
    }
    case "team":
      return (
        <div className="space-y-3">
          {title("Team")}
          <div
            className={cn(
              "grid gap-3",
              stacked ? "grid-cols-2" : "grid-cols-4",
            )}
          >
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="space-y-1.5">
                <div className="aspect-3/4 rounded bg-muted" />
                <SketchLine className="w-16" />
              </div>
            ))}
          </div>
          <div className="text-[12px] text-muted-foreground">
            Your staff from Bookings; hidden for a one-person business
          </div>
        </div>
      );
    case "workGallery": {
      const items = (section.items ?? []).filter((i: any) => i?.src);
      return (
        <div className="space-y-3">
          {title("Our work")}
          {items.length ? (
            <div className="grid auto-rows-[56px] grid-cols-4 gap-1.5">
              {items.slice(0, 5).map((it: any, i: number) => (
                <AppImage
                  width={240}
                  height={240}
                  key={`${it.src}:${i}`}
                  src={it.src}
                  alt=""
                  className={cn(
                    "h-full w-full rounded object-cover",
                    i === 0 && "col-span-2 row-span-2",
                  )}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed p-4 text-center text-[12px] text-muted-foreground">
              Add a photo to show your work.
            </div>
          )}
        </div>
      );
    }
    case "visit":
      return (
        <div
          className={cn("grid gap-3", stacked ? "grid-cols-1" : "grid-cols-2")}
        >
          <div className="space-y-2">
            {title("Find us")}
            <SketchLine className="w-32" />
            <SketchLine className="w-24" />
            <SketchLine className="w-28" />
            <div className="text-[12px] text-muted-foreground">
              Address and hours from Bookings
            </div>
          </div>
          <div className="relative h-24 overflow-hidden rounded bg-muted">
            {section.image?.src ? (
              <AppImage
                fill
                sizes="400px"
                src={section.image.src}
                alt=""
                className="object-cover"
              />
            ) : null}
          </div>
        </div>
      );
    case "policies": {
      const items = (section.items ?? []).filter(
        (i: any) => i?.title || i?.text,
      );
      return (
        <div className="space-y-3">
          {title("Before you come")}
          <div
            className={cn(
              "grid gap-3",
              stacked ? "grid-cols-1" : "grid-cols-3",
            )}
          >
            {items.map((it: any, i: number) => (
              <div key={i} className="space-y-1">
                <div className="text-xs font-semibold">{it.title}</div>
                <div className="text-[12px] leading-relaxed text-muted-foreground">
                  {it.text}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    default:
      return null;
  }
}

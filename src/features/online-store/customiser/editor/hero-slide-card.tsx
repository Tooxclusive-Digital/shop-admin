"use client";

import { AppImage } from "@/shared/ui/app-image";
import * as React from "react";
import { ChevronDown, ChevronUp, ImageIcon, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import type { HeroSlideDraft } from "../types/customiser.type";
import { LabeledInput, MoreOptions } from "../helpers/helpers";
import { LinkField } from "./link-field";
import { ProductField, productLabel } from "./product-field";

type FieldFocus = {
  onFocusField: (fieldId: string) => void;
  onBlurField: (fieldId: string) => void;
};

/**
 * One hero slide: its photo (and an optional phone photo), headline,
 * subtext and button. With several slides each is a row that opens to
 * edit; a lone slide is shown open, without the row.
 */
export function HeroSlideCard({
  slide,
  index,
  count,
  open,
  disabled,
  isUploading,
  photos = false,
  withProduct = photos,
  withWords = true,
  focus,
  onOpen,
  onPatch,
  onMove,
  onRemove,
  onUpload,
  onChooseImage,
  onChooseMobile,
  onClearMobile,
}: {
  slide: HeroSlideDraft;
  index: number;
  count: number;
  open: boolean;
  disabled: boolean;
  isUploading: boolean;
  /** Adire and Balogun: photos side by side with one set of words, which
   *  only the first carries. */
  photos?: boolean;
  /** Adire: each photo can name the product in it. */
  withProduct?: boolean;
  /** False where the words have fields of their own (Balogun). */
  withWords?: boolean;
  focus: FieldFocus;
  onOpen: () => void;
  onPatch: (changes: Partial<HeroSlideDraft>) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onUpload: () => void;
  onChooseImage: () => void;
  onChooseMobile: () => void;
  onClearMobile: () => void;
}) {
  const several = count > 1;
  const noun = photos ? "Photo" : "Banner";
  const words = withWords && (!photos || index === 0);
  // Without words of its own the first photo has no link either: the
  // button beside it is the one.
  const linked = words || index > 0;

  const body = (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="text-xs font-medium">Photo</div>
        {slide.imageSrc ? (
          <div className="h-36 w-full overflow-hidden rounded-lg border bg-muted">
            <AppImage
              width={480}
              height={144}
              src={slide.imageSrc}
              alt={slide.imageAlt || "Hero image"}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex h-36 w-full items-center justify-center rounded-lg border bg-muted/30 text-xs text-muted-foreground">
            {several
              ? `Choose a photo to show this ${noun.toLowerCase()}`
              : "No photo yet"}
          </div>
        )}
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={disabled || isUploading}
            onClick={onUpload}
          >
            Upload photo
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={disabled || isUploading}
            onClick={onChooseImage}
          >
            Choose from library
          </Button>
        </div>
      </div>

      {withProduct ? (
        <ProductField
          label="Product in this photo"
          hint="Optional. Its name and price show on the photo and link to it."
          value={slide.product ?? {}}
          onChange={(product) => onPatch({ product })}
          disabled={disabled}
        />
      ) : null}

      {words ? (
        <>
          <LabeledInput
            label="Headline"
            value={slide.heading}
            onChange={(v) => onPatch({ heading: v })}
            disabled={disabled}
            fieldId="hero.heading"
            onFocusField={focus.onFocusField}
            onBlurField={focus.onBlurField}
          />
          <LabeledInput
            label="Line under it"
            value={slide.subtext}
            onChange={(v) => onPatch({ subtext: v })}
            disabled={disabled}
            fieldId="hero.subtext"
            onFocusField={focus.onFocusField}
            onBlurField={focus.onBlurField}
          />
        </>
      ) : !linked || (withProduct && slide.product?.productSlug) ? null : (
        <div className="text-[12px] text-muted-foreground">
          {withProduct
            ? "Or link the photo somewhere else, such as a category."
            : "You can link this photo somewhere, such as a category."}
        </div>
      )}
      {!linked ||
      (!words && withProduct && slide.product?.productSlug) ? null : (
        <div className="grid grid-cols-2 gap-3">
          <LabeledInput
            label={words ? "Words on the button" : "Words on the link"}
            value={slide.ctaLabel}
            placeholder="Optional"
            onChange={(v) => onPatch({ ctaLabel: v })}
            disabled={disabled}
            fieldId="hero.cta"
            onFocusField={focus.onFocusField}
            onBlurField={focus.onBlurField}
          />
          <LinkField
            label={words ? "Button opens" : "Link opens"}
            value={slide.ctaHref}
            onChange={(v) => onPatch({ ctaHref: v })}
            disabled={disabled}
          />
        </div>
      )}
      <MoreOptions label="A different photo for phones">
        <div className="flex items-start gap-3">
          <div className="h-24 w-16 shrink-0 overflow-hidden rounded-md border bg-muted/30">
            {slide.mobileSrc ? (
              <AppImage
                width={64}
                height={96}
                src={slide.mobileSrc}
                alt="Photo for phones"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center px-1 text-center text-[11px] leading-tight text-muted-foreground">
                Same as above
              </div>
            )}
          </div>
          <div className="space-y-2">
            <div>
              <div className="text-[12px] text-muted-foreground">
                Optional. A tall photo usually looks better on a phone.
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled || isUploading}
                onClick={onChooseMobile}
              >
                Choose from library
              </Button>
              {slide.mobileSrc ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={disabled || isUploading}
                  onClick={onClearMobile}
                >
                  Remove
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </MoreOptions>
    </div>
  );

  if (!several) return body;

  return (
    <div className="rounded-lg border bg-card">
      <div className="flex items-center gap-3 p-2">
        <button
          type="button"
          onClick={onOpen}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
            {slide.imageSrc ? (
              <AppImage
                width={64}
                height={40}
                src={slide.imageSrc}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <ImageIcon className="size-4 text-muted-foreground" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-medium">
              {noun} {index + 1}
            </span>
            <span
              className={cn(
                "block truncate text-xs",
                slide.imageSrc ? "text-muted-foreground" : "text-destructive",
              )}
            >
              {slide.imageSrc
                ? withProduct && slide.product?.productSlug
                  ? productLabel(slide.product)
                  : words
                    ? slide.heading || "No headline"
                    : !linked
                      ? "Shows first"
                      : slide.ctaLabel ||
                        (withProduct ? "No product or link" : "No link")
                : "Needs a photo to show"}
            </span>
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-7"
            aria-label={`Move ${noun.toLowerCase()} up`}
            disabled={disabled || index === 0}
            onClick={() => onMove(-1)}
          >
            <ChevronUp className="size-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-7"
            aria-label={`Move ${noun.toLowerCase()} down`}
            disabled={disabled || index === count - 1}
            onClick={() => onMove(1)}
          >
            <ChevronDown className="size-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-7 text-muted-foreground hover:text-destructive"
            aria-label={`Remove ${noun.toLowerCase()}`}
            disabled={disabled}
            onClick={onRemove}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
      {open ? <div className="border-t p-3">{body}</div> : null}
    </div>
  );
}

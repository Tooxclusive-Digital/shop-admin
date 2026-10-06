/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { fieldHighlightClass } from "../helpers/helpers";
import type { PreviewBreakpoint } from "../types/customiser.type";
import { iconFor } from "../editor/about-feature-icons";

function safeSections(resolved: any) {
  const arr = resolved?.pages?.about?.sections;
  return Array.isArray(arr) ? arr : [];
}

function pickDraftOrBase(
  draftVal?: string | null,
  baseVal?: string | null
): string {
  return (draftVal ?? "").length ? (draftVal as string) : baseVal ?? "";
}

export function AboutPreview({
  resolved,
  draft,
  breakpoint = "desktop",
}: {
  resolved: any;
  draft: any;
  breakpoint?: PreviewBreakpoint;
}) {
  const sections = safeSections(resolved);
  const s0 = sections[0] ?? {};
  const s1 = sections[1] ?? {};

  // Hero 0
  const hero0Title = pickDraftOrBase(draft.aboutHero0Title, s0?.content?.title);
  const hero0Desc = pickDraftOrBase(
    draft.aboutHero0Description,
    s0?.content?.description
  );
  const hero0BgSrc = pickDraftOrBase(
    draft.aboutHero0BgSrc,
    s0?.background?.image?.src
  );

  // Split 1
  const split1Title = pickDraftOrBase(
    draft.aboutSplit1Title,
    s1?.content?.title
  );

  const baseParagraphs: string[] = Array.isArray(s1?.content?.paragraphs)
    ? s1.content.paragraphs
    : [];

  const splitParas = [
    pickDraftOrBase(draft.aboutSplit1Paragraph1, baseParagraphs[0]),
    pickDraftOrBase(draft.aboutSplit1Paragraph2, baseParagraphs[1]),
    pickDraftOrBase(draft.aboutSplit1Paragraph3, baseParagraphs[2]),
  ].filter((p) => p?.trim().length);

  const splitImgSrc = pickDraftOrBase(draft.aboutSplit1ImgSrc, s1?.image?.src);

  const splitCtaLabel = pickDraftOrBase(
    draft.aboutSplit1CtaLabel,
    s1?.content?.cta?.label
  );
  const splitCtaHref = pickDraftOrBase(
    draft.aboutSplit1CtaHref,
    s1?.content?.cta?.href
  );

  // "features" style: caption over the image, icon-and-text items beside it.
  const splitIsFeatures =
    (draft.aboutSplit1Variant ?? s1?.layout?.variant) === "features";
  const splitCaption = draft.aboutSplit1Caption ?? s1?.content?.caption ?? "";
  const splitFeatures: { icon?: string; iconSrc?: string; text: string }[] = (
    draft.aboutSplit1Features ?? s1?.content?.features ?? []
  ).filter((f: { text?: string }) => f?.text?.trim());

  const focusedField: string | null | undefined = draft.focusedField;

  return (
    <div className="p-6">
      <div className="mx-auto max-w-[1100px] space-y-10">
        {/* HERO 0 */}
        <section className="rounded-xl border bg-white overflow-hidden">
          <div className="relative h-80 bg-black/10">
            {hero0BgSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={hero0BgSrc}
                alt="About hero background"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-muted" />
            )}

            <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/40 to-black/20" />

            <div className="relative z-10 h-full flex items-center text-center">
              <div
                className={cn(
                  "text-white space-y-3",
                  breakpoint === "mobile" ? "px-4 max-w-xs" : "px-10 max-w-2xl"
                )}
              >
                <div
                  className={cn(
                    "font-semibold w-fit mx-auto",
                    breakpoint === "mobile" ? "text-xl" : "text-3xl",
                    fieldHighlightClass(focusedField, "about.hero0.title")
                  )}
                >
                  {hero0Title || "About headline"}
                </div>
                <div
                  className={cn(
                    "opacity-90 w-fit mx-auto",
                    breakpoint === "mobile" ? "text-xs" : "text-sm",
                    fieldHighlightClass(
                      focusedField,
                      "about.hero0.description"
                    )
                  )}
                >
                  {hero0Desc || "About hero description"}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SPLIT 1 */}
        <section className="overflow-hidden">
          <div
            className={cn(
              "grid items-stretch",
              breakpoint === "mobile" ? "grid-cols-1" : "grid-cols-2",
            )}
          >
            {/* Image (left) */}
            <div
              className={cn(
                "relative bg-muted",
                splitIsFeatures ? "min-h-[360px]" : "min-h-[280px]",
              )}
            >
              {splitImgSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={splitImgSrc}
                  alt="About split image"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
                  No image selected
                </div>
              )}
              {splitIsFeatures && splitCaption ? (
                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/60 to-transparent p-4 pt-16">
                  <div className="text-xl font-semibold leading-tight text-white">
                    {splitCaption}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Content (right) */}
            {splitIsFeatures ? (
              <div className="flex flex-col items-center justify-center gap-6 p-8 text-center">
                {split1Title ? (
                  <div className="text-xl font-semibold">{split1Title}</div>
                ) : null}
                {splitFeatures.length ? (
                  splitFeatures.map((f, idx) => {
                    const Icon = iconFor(f.icon);
                    return (
                      <div key={idx} className="flex flex-col items-center gap-2">
                        {f.iconSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={f.iconSrc}
                            alt=""
                            className="size-9 object-contain"
                          />
                        ) : Icon ? (
                          <Icon
                            className="size-8"
                            strokeWidth={1.25}
                            style={{ color: "hsl(var(--preview-primary))" }}
                          />
                        ) : null}
                        <div className="text-sm">{f.text}</div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-xs text-muted-foreground">
                    Add features in the editor.
                  </div>
                )}
              </div>
            ) : (
            <div className="p-8 space-y-4">
              <div
                className={cn(
                  "text-xl font-semibold w-fit",
                  fieldHighlightClass(focusedField, "about.split1.title")
                )}
              >
                {split1Title || "Section title"}
              </div>

              <div
                className={cn(
                  "space-y-3 text-sm text-muted-foreground",
                  fieldHighlightClass(focusedField, "about.split1.paragraphs")
                )}
              >
                {splitParas.length ? (
                  splitParas.map((p: string, idx: number) => (
                    <p key={idx} className="leading-6">
                      {p}
                    </p>
                  ))
                ) : (
                  <p className="leading-6">Add paragraphs in the editor.</p>
                )}
              </div>

              {splitCtaLabel && (
                <div className="pt-2">
                  <a
                    href={splitCtaHref || "#"}
                    onClick={(e) => e.preventDefault()}
                    className={cn(
                      "inline-flex items-center justify-center rounded-full px-5 py-2 text-sm font-medium",
                      fieldHighlightClass(focusedField, "about.split1.cta")
                    )}
                    style={{
                      backgroundColor: "hsl(var(--preview-primary))",
                      color: "hsl(var(--preview-primary-foreground))",
                    }}
                  >
                    {splitCtaLabel}
                  </a>
                </div>
              )}
            </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}


/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { AppImage } from "@/shared/ui/app-image";
import * as React from "react";
import { cn } from "@/lib/utils";
import { fieldHighlightClass } from "../helpers/helpers";
import type { PreviewBreakpoint } from "../types/customiser.type";

function safeSections(resolved: any) {
  const arr = resolved?.pages?.services?.sections;
  return Array.isArray(arr) ? arr : [];
}

function pickDraftOrBase(
  draftVal?: string | null,
  baseVal?: string | null
): string {
  return (draftVal ?? "").length ? (draftVal as string) : baseVal ?? "";
}

export function ServicesPreview({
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

  const hero0Title = pickDraftOrBase(
    draft.servicesHero0Title,
    s0?.content?.title
  );
  const hero0Desc = pickDraftOrBase(
    draft.servicesHero0Description,
    s0?.content?.description
  );
  const hero0BgSrc = pickDraftOrBase(
    draft.servicesHero0BgSrc,
    s0?.background?.image?.src
  );

  const focusedField: string | null | undefined = draft.focusedField;

  return (
    <div className="p-6">
      <div className="mx-auto max-w-[1100px] space-y-10">
        {/* HERO 0 */}
        <section className="rounded-xl border bg-white overflow-hidden">
          <div className="relative h-80 bg-black/10">
            {hero0BgSrc ? (
              <AppImage
                fill
                sizes="900px"
                src={hero0BgSrc}
                alt="Services hero background"
                className="object-cover"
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
                    fieldHighlightClass(focusedField, "services.hero0.title")
                  )}
                >
                  {hero0Title || "View Bridal Packages"}
                </div>
                <div
                  className={cn(
                    "opacity-90 w-fit mx-auto",
                    breakpoint === "mobile" ? "text-xs" : "text-sm",
                    fieldHighlightClass(
                      focusedField,
                      "services.hero0.description"
                    )
                  )}
                >
                  {hero0Desc || "Services & Pricing page description"}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

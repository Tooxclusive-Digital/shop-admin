"use client";

import * as React from "react";
import { Search, ShoppingCart, User, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import type { DraftState, PreviewBreakpoint } from "../types/customiser.type";
import { statusOf, type Announcement } from "../announcements/announcements";

// The store's button colour when the theme gives it as a hex; otherwise
// near-black, so a button never renders as bare text.
const PRIMARY = "hsl(var(--preview-primary, 0 0% 9%))";
const PRIMARY_FG = "hsl(var(--preview-primary-foreground, 0 0% 98%))";

const FRAME: Record<PreviewBreakpoint, { width: string; height: number }> = {
  desktop: { width: "100%", height: 600 },
  tablet: { width: "768px", height: 680 },
  mobile: { width: "390px", height: 720 },
};

/**
 * The store's first screen with the announcement over it, as shoppers will
 * see it: a popup in the middle on a computer or tablet, a card at the
 * bottom on a phone (the storefront's announcement layer does the same).
 * It shows the one being edited whatever its dates, so the merchant sees it
 * before it starts.
 */
export function AnnouncementPreview({
  resolved,
  draft,
  breakpoint,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  breakpoint: PreviewBreakpoint;
}) {
  const list = draft.announcements ?? [];
  const open = list.find((a) => a.id === draft.announcementOpenId);
  const live = list.filter((a) => statusOf(a) === "live");

  const popup =
    open && open.kind !== "bar"
      ? open
      : open
        ? undefined
        : live.find((a) => a.kind !== "bar" && a.title?.trim());
  const bar =
    open?.kind === "bar" ? open : live.find((a) => a.kind === "bar" && a.message?.trim());

  const usualBar = draft.announcementEnabled ? draft.announcementText : "";
  const barText = bar ? bar.message?.trim() || "Your message" : usualBar;

  const storeName = resolved.store?.name ?? "Your store";
  const logoUrl = draft.logoUrl || resolved.theme?.assets?.logoUrl || "";
  const hero = resolved.pages?.home?.hero as
    | { image?: { src?: string } ; slides?: Array<{ image?: { src?: string } }> }
    | undefined;
  const heroSrc =
    draft.heroImageSrc || hero?.image?.src || hero?.slides?.[0]?.image?.src || "";
  const phone = breakpoint === "mobile";
  const frame = FRAME[breakpoint];

  return (
    <div className="p-2">
      <div
        className="relative mx-auto flex flex-col overflow-hidden rounded-xl border bg-white text-neutral-900 transition-[max-width] duration-200"
        style={{ maxWidth: frame.width, height: frame.height }}
      >
        {barText ? (
          <div
            className="px-4 py-2.5 text-center text-xs font-semibold"
            style={{
              backgroundColor: PRIMARY,
              color: PRIMARY_FG,
            }}
          >
            {barText}
            {bar?.button?.label?.trim() ? (
              <span className="ml-2 underline">{bar.button.label}</span>
            ) : null}
          </div>
        ) : null}

        <div className="flex items-center gap-4 border-b px-4 py-3">
          {logoUrl ? (
            <AppImage
              width={140}
              height={28}
              src={logoUrl}
              alt={`${storeName} logo`}
              className="h-7 w-auto"
            />
          ) : (
            <span className="text-sm font-semibold">{storeName}</span>
          )}
          <span className="flex-1" />
          <span className="flex items-center gap-3 text-neutral-500">
            <Search className="size-4" />
            <User className="size-4" />
            <ShoppingCart className="size-4" />
          </span>
        </div>

        <div className="relative flex-1 bg-neutral-100">
          {heroSrc ? (
            <AppImage
              src={heroSrc}
              alt=""
              fill
              sizes="1100px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-2xl font-semibold text-neutral-300">
              {storeName}
            </div>
          )}
        </div>

        {popup ? (
          phone ? (
            <PhoneCard announcement={popup} />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 p-4">
              <Popup announcement={popup} />
            </div>
          )
        ) : null}
      </div>
      {!popup && !bar ? (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Nothing is running. Open an announcement to see it here.
        </p>
      ) : null}
    </div>
  );
}

function CodeChip({ code, small }: { code: string; small?: boolean }) {
  return (
    <span
      className={cn(
        "flex items-center justify-between gap-3 rounded-sm border border-dashed border-neutral-400",
        small ? "px-2 py-1 text-xs" : "px-3 py-2 text-sm",
      )}
    >
      <span className="font-mono font-semibold tracking-wider">{code}</span>
      <span className="text-xs font-medium underline">Copy</span>
    </span>
  );
}

function ActionButton({ label, small }: { label: string; small?: boolean }) {
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-sm font-medium",
        small ? "h-8 px-3 text-xs" : "h-11 w-full text-sm",
      )}
      style={{
        backgroundColor: PRIMARY,
        color: PRIMARY_FG,
      }}
    >
      {label}
    </span>
  );
}

function Popup({ announcement: a }: { announcement: Announcement }) {
  const emails = a.kind === "emails";
  return (
    <div className="relative w-full max-w-[400px] overflow-hidden rounded-md bg-white shadow-xl">
      <span className="absolute right-3 top-3 z-10 flex size-7 items-center justify-center rounded-full bg-white/90 text-neutral-600">
        <X className="size-4" />
      </span>
      {a.image?.src ? (
        <div className="relative aspect-[16/9] w-full bg-neutral-100">
          <AppImage src={a.image.src} alt="" fill sizes="400px" className="object-cover" />
        </div>
      ) : null}
      <div className="px-6 pb-6 pt-7 text-center">
        <div className="text-xl font-semibold leading-snug">
          {a.title?.trim() || "Your title"}
        </div>
        {a.message?.trim() ? (
          <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-neutral-500">
            {a.message}
          </p>
        ) : null}
        {emails ? (
          <div className="mt-5 space-y-2.5">
            <span className="flex h-11 items-center rounded-sm border border-neutral-300 px-3 text-left text-sm text-neutral-400">
              Email address
            </span>
            <ActionButton label={a.button?.label?.trim() || "Subscribe"} />
            <span className="block text-xs text-neutral-500">No thanks</span>
          </div>
        ) : (
          <div className="mt-5 space-y-2.5">
            {a.discountCode ? <CodeChip code={a.discountCode.code} /> : null}
            {a.button?.label?.trim() ? (
              <ActionButton label={a.button.label} />
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

function PhoneCard({ announcement: a }: { announcement: Announcement }) {
  const emails = a.kind === "emails";
  return (
    <div className="absolute inset-x-3 bottom-3 rounded-lg border bg-white p-3.5 shadow-lg">
      <div className="flex gap-3">
        {a.image?.src ? (
          <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-neutral-100">
            <AppImage src={a.image.src} alt="" fill sizes="64px" className="object-cover" />
          </div>
        ) : null}
        <div className="min-w-0 flex-1 pr-6">
          <div className="text-sm font-semibold leading-snug">
            {a.title?.trim() || "Your title"}
          </div>
          {a.message?.trim() ? (
            <p className="mt-0.5 line-clamp-2 text-xs text-neutral-500">
              {a.message}
            </p>
          ) : null}
        </div>
        <X className="absolute right-3 top-3 size-4 text-neutral-500" />
      </div>
      {emails ? (
        <div className="mt-3 flex gap-2">
          <span className="flex h-8 flex-1 items-center rounded-sm border border-neutral-300 px-2 text-xs text-neutral-400">
            Email address
          </span>
          <ActionButton small label={a.button?.label?.trim() || "Subscribe"} />
        </div>
      ) : a.discountCode || a.button?.label?.trim() ? (
        <div className="mt-3 flex items-center gap-2">
          {a.discountCode ? (
            <span className="flex-1">
              <CodeChip small code={a.discountCode.code} />
            </span>
          ) : null}
          {a.button?.label?.trim() ? (
            <ActionButton small label={a.button.label} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

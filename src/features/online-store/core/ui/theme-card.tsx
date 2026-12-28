"use client";

import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";

type Props = {
  title: string;
  subtitle?: string;
  imageSrc: string;
  disabled?: boolean;
  /**
   * Why this card is locked, shown in place of the default "Coming soon"
   * pill. A theme can be unpickable for more than one reason (premium,
   * or needing a feature the company doesn't have turned on), and the
   * pill is the only place the merchant finds out which.
   */
  lockedReason?: string;
  selected?: boolean; // active
  onClick?: () => void;
  /** A finished shop wearing this theme, to look around in. */
  demoUrl?: string;
};

export function ThemeCard({
  title,
  subtitle,
  imageSrc,
  disabled,
  lockedReason,
  selected,
  onClick,
  demoUrl,
}: Props) {
  const card = (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-disabled={disabled}
      className={cn(
        "group relative w-full overflow-hidden rounded-2xl text-left transition",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        selected ? "ring-2 ring-primary" : "hover:ring-1 hover:ring-border",
        disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer",
      )}
    >
      {/* Image */}
      <div className="relative aspect-square w-full bg-muted">
        <Image
          src={imageSrc}
          alt={title}
          fill
          sizes="(max-width: 768px) 100vw, 520px"
          className="object-cover"
          priority={selected}
        />

        {/* Readability gradient */}
        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/25 to-transparent" />

        {/* Hover darken */}
        <div
          className={cn(
            "absolute inset-0 bg-black/0 transition",
            disabled ? "bg-black/10" : "group-hover:bg-black/35",
          )}
        />

        {/* Center hover text (NOT a button) */}
        {!disabled && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
            <div className="text-2xl font-bold tracking-wide text-white drop-shadow">
              Customize
            </div>
          </div>
        )}

        {/* Bottom content (always visible) */}
        <div className="absolute bottom-3 left-3 right-3">
          <div className="flex items-end justify-between gap-3">
            {/* Title / subtitle */}
            <div className="min-w-0">
              <div className="truncate text-xl font-extrabold text-white">
                {title}
              </div>
              {subtitle && (
                <div className="mt-1 line-clamp-2 text-xs text-secondary">
                  {subtitle}
                </div>
              )}
            </div>

            {/* Status pill (bottom-right) — solid colors, not the
                semantic Badge component: this sits on a photo with a
                dark gradient, so the tinted/translucent status colors
                lose contrast here (they're designed for plain table rows). */}
            <div className="shrink-0">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap shadow-sm",
                  disabled
                    ? "bg-white/20 text-white backdrop-blur-sm"
                    : selected
                      ? "bg-emerald-500 text-white"
                      : "bg-white text-foreground",
                )}
              >
                {disabled
                  ? (lockedReason ?? "Coming soon")
                  : selected
                    ? "Active"
                    : "Available"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </button>
  );

  if (!demoUrl) return card;

  // Beside the card rather than in it: a link can't sit inside a button.
  return (
    <div className="space-y-2">
      {card}
      <Button variant="ghost" size="sm" asChild>
        <a
          href={demoUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`View demo of ${title}`}
        >
          <ExternalLink className="size-4" />
          View demo
        </a>
      </Button>
    </div>
  );
}

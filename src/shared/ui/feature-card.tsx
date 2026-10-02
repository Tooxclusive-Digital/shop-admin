import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * The card shared by the "turn things on" settings pages (Plugins,
 * Integrations, Payment methods) so all three read as one family: an icon
 * in a small outlined tile top-left, the switch or status top-right, the
 * name and description below, and any actions pinned to the bottom.
 *
 * Each page used to style its own: shadowed cards with 60px brand logos on
 * Integrations, a 20px title beside the icon on Payment methods, and
 * colour-banded cards on Plugins. A third-party logo keeps its brand
 * colour inside the tile; everything else stays neutral.
 */
export function FeatureCard({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex h-full flex-col rounded-xl border bg-card p-5",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** The icon tile, and the switch or status beside it. */
export function FeatureCardHeader({
  icon,
  iconClassName,
  iconStyle,
  action,
}: {
  icon: React.ReactNode;
  /** e.g. text-primary when a plugin is on. */
  iconClassName?: string;
  /** A brand colour, for third-party logos. */
  iconStyle?: React.CSSProperties;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span
        className={cn(
          // Sizes whatever it's given — a react-icons glyph sized 30 or
          // 60 in its config, or a logo image — to the same footprint.
          "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border text-muted-foreground transition-colors [&_img]:size-6 [&_img]:object-contain [&_svg]:size-5",
          iconClassName,
        )}
        style={iconStyle}
      >
        {icon}
      </span>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function FeatureCardTitle({
  children,
  subtitle,
}: {
  children: React.ReactNode;
  /** A short label under the name, e.g. a plugin's group. */
  subtitle?: React.ReactNode;
}) {
  return (
    <div className="mt-4 min-w-0">
      <h3 className="truncate text-[15px] font-semibold text-foreground">
        {children}
      </h3>
      {subtitle ? (
        <div className="text-xs text-muted-foreground">{subtitle}</div>
      ) : null}
    </div>
  );
}

export function FeatureCardDescription({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mt-2 text-sm leading-relaxed text-muted-foreground">
      {children}
    </div>
  );
}

/** Actions and status, pinned to the bottom so a row of cards lines up
 * whatever their descriptions' lengths. */
export function FeatureCardFooter({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "mt-auto flex flex-wrap items-center justify-between gap-3 pt-4",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Connection status as a dot and a word, not a filled pill. Only a live
 * connection gets colour; amber marks one that's part-way set up. */
export function FeatureCardStatus({
  tone,
  children,
}: {
  tone: "on" | "pending" | "off";
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span
        className={cn(
          "size-1.5 rounded-full",
          tone === "on"
            ? "bg-emerald-500"
            : tone === "pending"
              ? "bg-amber-500"
              : "bg-foreground/25",
        )}
      />
      {children}
    </span>
  );
}

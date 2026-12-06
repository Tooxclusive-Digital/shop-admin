"use client";

import Link from "next/link";
import { PiGear } from "react-icons/pi";
import { cn } from "@/lib/utils";

type PinnedLinkProps = {
  active: boolean;
  iconOnly?: boolean;
  /** The mobile sheet closes itself on navigating. */
  onNavigate?: () => void;
};

/**
 * A row pinned at the foot of the nav (above the account row on desktop,
 * at the bottom of the mobile sheet): always in the same place, whatever
 * the list above holds or however far it is scrolled.
 */
function SidebarPinnedLink({
  href,
  label,
  icon,
  active,
  iconOnly = false,
  onNavigate,
}: PinnedLinkProps & {
  href: string;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-label={iconOnly ? label : undefined}
      aria-current={active ? "page" : undefined}
      title={iconOnly ? label : undefined}
      className={cn(
        "mb-1 flex items-center gap-3 rounded-lg py-[7px] text-[13px] transition-colors",
        iconOnly ? "justify-center px-2" : "px-3",
        // Active: 2px more above and below, the rows around it held
        // still by the margins.
        active
          ? "-mt-0.5 mb-0.5 bg-primary/10 py-[9px] font-semibold text-primary"
          : "font-medium text-sidebar-foreground/75 hover:bg-foreground/[0.05] hover:text-sidebar-foreground",
      )}
    >
      <span
        className={cn(
          "flex shrink-0",
          // The rail's icons stand alone, so they're drawn a little larger.
          iconOnly ? "[&_svg]:size-[22px]" : "[&_svg]:size-[18px]",
          active ? "text-primary" : "text-muted-foreground",
        )}
      >
        {icon}
      </span>
      {!iconOnly && <span className="truncate">{label}</span>}
    </Link>
  );
}

/**
 * Settings, pinned at the foot of the nav. It replaced the cog in the top
 * nav, so the way into settings sits with the rest of the navigation, as
 * in Shopify.
 */
export function SidebarSettingsLink(props: PinnedLinkProps) {
  return (
    <SidebarPinnedLink
      href="/settings"
      label="Settings"
      icon={<PiGear size={22} />}
      {...props}
    />
  );
}

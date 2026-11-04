"use client";

import Link from "next/link";
import { PiGear } from "react-icons/pi";
import { cn } from "@/lib/utils";

/**
 * Settings, pinned at the foot of the nav (above the account row on
 * desktop, at the bottom of the mobile sheet): always in the same place,
 * whatever the list above holds or however far it is scrolled. It
 * replaced the cog in the top nav, so the way into settings sits with
 * the rest of the navigation, as in Shopify.
 */
export function SidebarSettingsLink({
  active,
  iconOnly = false,
  onNavigate,
}: {
  active: boolean;
  iconOnly?: boolean;
  /** The mobile sheet closes itself on navigating. */
  onNavigate?: () => void;
}) {
  return (
    <Link
      href="/settings"
      onClick={onNavigate}
      aria-label={iconOnly ? "Settings" : undefined}
      aria-current={active ? "page" : undefined}
      title={iconOnly ? "Settings" : undefined}
      className={cn(
        "mb-1 flex items-center gap-3 rounded-lg py-2 text-[13.5px] transition-colors",
        iconOnly ? "justify-center px-2" : "px-3",
        active
          ? "bg-primary/10 font-semibold text-primary"
          : "font-medium text-sidebar-foreground/75 hover:bg-foreground/[0.05] hover:text-sidebar-foreground",
      )}
    >
      <span
        className={cn(
          "flex shrink-0 [&_svg]:size-5",
          active ? "text-primary" : "text-muted-foreground",
        )}
      >
        <PiGear size={22} />
      </span>
      {!iconOnly && "Settings"}
    </Link>
  );
}

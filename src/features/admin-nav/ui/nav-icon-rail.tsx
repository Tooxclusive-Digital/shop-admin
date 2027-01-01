"use client";

import Link from "next/link";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { Badge } from "@/shared/ui/badge";
import {
  isDivider,
  type MenuItem,
  type NavItem,
} from "../config/admin-nav.config";
import { isLinkOrDescendant, isRowActive } from "../hooks/use-admin-nav-menu";
import { cn } from "@/lib/utils";

/**
 * The sidebar as icons only, with each row's name on hover: what the pages
 * in RAIL_PATHS show while they're open. It keeps the whole menu, with the
 * icons the size they are in the full sidebar. A row with pages under it
 * (Finance) opens its first page, as it does in the full sidebar, and
 * counts as the current row on any of them. Gaps stay where the full
 * sidebar has them, and its Plugins heading is a line.
 */
export function NavIconRail({
  filteredMenu,
  pathname,
  getItemBadge,
}: {
  filteredMenu: MenuItem[];
  pathname: string;
  getItemBadge: (item: NavItem) => number | null;
}) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      {filteredMenu.map((item, index) => {
        if (isDivider(item)) {
          // Only between rows: none at the very top or bottom.
          if (index === 0 || index === filteredMenu.length - 1) return null;
          // Plugins has no room for its name here, so it's a line between
          // the main menu and what's been turned on. Other headings, for
          // stores with bookings, are gaps.
          return item.name === "plugins" ? (
            <div
              key={`line-${index}`}
              role="separator"
              aria-label={item.title}
              className="my-2 h-px w-7 shrink-0 bg-foreground/25"
            />
          ) : (
            <div key={`gap-${index}`} aria-hidden className="h-3 shrink-0" />
          );
        }

        const subs = (item.subItems ?? []).filter(
          (s): s is NavItem => !isDivider(s),
        );
        const href = item.link ?? subs.find((s) => !s.locked && s.link)?.link;
        const isActive =
          isRowActive(pathname, item) ||
          subs.some((s) => isLinkOrDescendant(pathname, s.link, s.exact));
        const panel = !!item.panel && !item.locked;
        const badge = item.locked ? null : getItemBadge(item);

        const iconClass =
          "relative flex size-9 items-center justify-center rounded-lg transition-colors [&_svg]:size-[18px]";

        // Locked rows look as they do in the full sidebar: a missing plan
        // still leads to the plans; a missing permission leads nowhere.
        const lockedHref =
          item.locked && item.lockReason !== "permission"
            ? `/billing/plans${item.requiredPlan ? `?required=${item.requiredPlan}` : ""}`
            : null;

        const trigger = item.locked ? (
          lockedHref ? (
            <Link
              href={lockedHref}
              aria-label={`${item.title} (upgrade)`}
              className={cn(
                iconClass,
                "text-muted-foreground/45 hover:bg-foreground/[0.05]",
              )}
            >
              {item.icon}
            </Link>
          ) : (
            <span
              aria-label={item.title}
              aria-disabled
              className={cn(
                iconClass,
                "cursor-not-allowed text-muted-foreground/35",
              )}
            >
              {item.icon}
            </span>
          )
        ) : (
          <Link
            href={href ?? "#"}
            aria-label={item.title}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              iconClass,
              isActive
                ? "bg-primary/10 text-primary"
                : panel
                  ? // The full sidebar's panel, as a tinted tile.
                    "bg-primary/[0.06] text-primary ring-1 ring-primary/15 ring-inset hover:bg-primary/10"
                  : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-sidebar-foreground",
            )}
          >
            {panel ? (item.panelIcon ?? item.icon) : item.icon}
            {badge ? (
              <Badge
                variant="count"
                className="absolute -right-1 -top-1 h-4 min-w-4 px-1 text-[10px]"
              >
                {badge}
              </Badge>
            ) : null}
          </Link>
        );

        return (
          <Tooltip key={`${item.title}-${index}`}>
            <TooltipTrigger asChild>{trigger}</TooltipTrigger>
            <TooltipContent side="right">
              {item.title}
              {lockedHref && item.requiredPlan ? ` · ${item.requiredPlan}` : ""}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}

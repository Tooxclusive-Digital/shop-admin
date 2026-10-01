"use client";

import Link from "next/link";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { Badge } from "@/shared/ui/badge";
import { isDivider, type MenuItem, type NavItem } from "../config/admin-nav.config";
import { isLinkOrDescendant } from "../hooks/use-admin-nav-menu";
import { cn } from "@/lib/utils";

/**
 * The icon-only rail sales view swaps NavMenuList for — a counter PC is
 * running one screen at a time, so the sidebar's job shifts from
 * navigating a large admin to staying out of the way of it. Only usable
 * because sales view has already flattened the menu to plain top-level
 * rows (see salesView() in use-admin-nav-menu.tsx): no subItems, no
 * "More" divider, no group headers to represent in a narrow rail, so
 * this can stay a simple icon list rather than needing NavMenuList's
 * full expand/collapse machinery.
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
    <div className="flex flex-col items-center gap-1">
      {filteredMenu.map((item, index) => {
        if (isDivider(item)) return null;

        const isActive = isLinkOrDescendant(pathname, item.link, item.exact);
        const badge = getItemBadge(item);

        return (
          <Tooltip key={`${item.title}-${index}`}>
            <TooltipTrigger asChild>
              <Link
                href={item.link ?? "#"}
                aria-label={item.title}
                className={cn(
                  "relative flex size-10 items-center justify-center rounded-lg transition-colors [&_svg]:size-5",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-sidebar-foreground",
                )}
              >
                {item.icon}
                {badge ? (
                  <Badge className="absolute -right-1 -top-1 h-4 min-w-4 justify-center rounded-full px-1 text-[10px]">
                    {badge}
                  </Badge>
                ) : null}
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right">{item.title}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}

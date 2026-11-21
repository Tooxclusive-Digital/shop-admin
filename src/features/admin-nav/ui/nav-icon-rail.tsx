"use client";

import Link from "next/link";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { Badge } from "@/shared/ui/badge";
import {
  isDivider,
  type MenuItem,
  type NavItem,
} from "../config/admin-nav.config";
import { isLinkOrDescendant } from "../hooks/use-admin-nav-menu";
import { cn } from "@/lib/utils";
import { useAssistantPanel } from "@/features/assistant/panel/assistant-panel-provider";

/**
 * The sidebar as icons only, with each row's name on hover: what the AI
 * Assistant and Point of Sale show while they're open. It keeps the whole
 * menu. A row with pages under it (Deals, Marketing, Finance) opens its
 * first page, as it does in the full sidebar, and counts as the current
 * row on any of them. Gaps stay where the full sidebar has them.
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
  const assistantPanel = useAssistantPanel();
  return (
    <div className="flex flex-col items-center gap-1">
      {filteredMenu.map((item, index) => {
        if (isDivider(item)) {
          // Only between rows: none at the very top or bottom.
          const edge = index === 0 || index === filteredMenu.length - 1;
          return edge ? null : (
            <div key={`gap-${index}`} aria-hidden className="h-3" />
          );
        }

        const subs = (item.subItems ?? []).filter(
          (s): s is NavItem => !isDivider(s),
        );
        const href = item.link ?? subs.find((s) => !s.locked && s.link)?.link;
        const isActive =
          isLinkOrDescendant(pathname, item.link, item.exact) ||
          subs.some((s) => isLinkOrDescendant(pathname, s.link, s.exact));
        const badge = item.locked ? null : getItemBadge(item);

        const iconClass =
          "relative flex size-10 items-center justify-center rounded-lg transition-colors [&_svg]:size-[22px]";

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
            onClick={(e) => {
              // As in the full menu: the AI Assistant opens beside the
              // page; a new tab still opens the full page.
              if (
                href === "/assistant" &&
                assistantPanel?.available &&
                !e.metaKey &&
                !e.ctrlKey &&
                !e.shiftKey &&
                e.button === 0
              ) {
                e.preventDefault();
                assistantPanel.openPanel();
              }
            }}
            className={cn(
              iconClass,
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

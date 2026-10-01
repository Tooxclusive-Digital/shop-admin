"use client";

import { AnimatePresence, motion, Variants } from "framer-motion";
import Link from "next/link";
import { ChevronDown, Lock } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { Badge } from "@/shared/ui/badge";
import { cn } from "@/lib/utils";
import {
  isDivider,
  type MenuItem,
  type NavItem,
} from "../config/admin-nav.config";
import {
  ENTERPRISE_CONTACT_EMAIL,
  MORE_DIVIDER_TITLE,
  isEnterpriseLocked,
  isLinkOrDescendant,
  lockTooltipText,
} from "../hooks/use-admin-nav-menu";

// The stagger is indexed by position in the whole menu, so without a cap
// a row near the bottom waits on every row above it — the sections
// revealed by "More" sit at index 15+, which was most of a second of
// nothing before they appeared. Capped so the last row starts within
// ~200ms while the cascade is still visible near the top.
const STAGGER_STEP = 0.02;
const STAGGER_MAX = 0.2;
const staggerDelay = (i: number) => Math.min(i * STAGGER_STEP, STAGGER_MAX);

const navItemVariants: Variants = {
  hidden: { opacity: 0, x: -6 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      delay: staggerDelay(i),
      duration: 0.16,
      ease: "easeOut" as const,
    },
  }),
};

// Sub-list branch colours. The grey is opaque, not an alpha, so the
// trunk and a row's curve don't darken where they overlap; the blue path
// sits above it.
const BRANCH_GREY = {
  bg: "bg-[color-mix(in_srgb,var(--muted-foreground)_30%,white)]",
  border: "border-[color-mix(in_srgb,var(--muted-foreground)_30%,white)]",
};
const BRANCH_BLUE = { bg: "z-[1] bg-primary", border: "z-[1] border-primary" };

const subItemVariants: Variants = {
  hidden: { opacity: 0, x: -4 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      delay: Math.min(i * 0.015, 0.09),
      duration: 0.13,
      ease: "easeOut" as const,
    },
  }),
};

/**
 * The actual nav row rendering — extracted so AdminSidebar (desktop) and
 * MobileMoreNav (mobile "More" sheet) render byte-for-byte the same
 * badges, lock states, and expand/collapse behavior instead of two
 * hand-maintained copies that can drift apart. Both consume
 * useAdminNavMenu for the underlying data/state this needs.
 */
export function NavMenuList({
  filteredMenu,
  pathname,
  getItemBadge,
  openSection,
  toggleSection,
  sectionRefs,
  onNavigate,
  showMore = true,
  toggleMore,
}: {
  filteredMenu: MenuItem[];
  pathname: string;
  getItemBadge: (item: NavItem) => number | null;
  openSection: string | null;
  toggleSection: (title: string) => void;
  sectionRefs: React.MutableRefObject<Map<string, HTMLDivElement | null>>;
  /** Fired when a real link is clicked — mobile uses this to close the
   * sheet; desktop leaves it undefined since there's nothing to close. */
  onNavigate?: () => void;
  /** Whether the sections under "More" are expanded. Defaults to true so
   * a surface that doesn't pass a toggle (the mobile More sheet, which is
   * itself already a "more" surface) renders them plainly. */
  showMore?: boolean;
  toggleMore?: () => void;
}) {
  const moreIndex = filteredMenu.findIndex(
    (item) => isDivider(item) && item.title === MORE_DIVIDER_TITLE,
  );
  const collapsible = moreIndex !== -1 && !!toggleMore;

  return (
    <>
      {filteredMenu.map((item, index) => {
        // Everything after the More divider is hidden while collapsed.
        if (collapsible && !showMore && index > moreIndex) return null;

        if (isDivider(item)) {
          const label = item.name ?? item.title;

          // "More" is a control, not a caption: a full-width row that
          // reads as one target across the whole sidebar. No chevron —
          // the label itself swaps to "Less", which says the same thing
          // without a second glyph competing with the section chevrons
          // below it, which mean something different.
          if (collapsible && index === moreIndex) {
            return (
              <motion.button
                key={label}
                type="button"
                onClick={toggleMore}
                aria-expanded={showMore}
                custom={index}
                initial="hidden"
                animate="visible"
                variants={navItemVariants}
                className="mt-3 flex w-full cursor-pointer items-center gap-3 rounded-lg border-t border-sidebar-border px-3 pt-3 pb-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-sidebar-foreground"
              >
                <span>{showMore ? "Less" : label}</span>
                <ChevronDown
                  size={14}
                  className={cn(
                    "ml-auto transition-transform",
                    showMore && "rotate-180",
                  )}
                />
              </motion.button>
            );
          }

          return (
            <motion.div
              key={label}
              custom={index}
              initial="hidden"
              animate="visible"
              variants={navItemVariants}
              className="px-3 pt-5 pb-1 text-xs font-medium text-muted-foreground"
            >
              {label}
            </motion.div>
          );
        }

        const hasSub = Boolean(item.subItems?.length);
        const isSectionOpen = hasSub && openSection === item.title;
        const isActiveTopLevel =
          !hasSub && isLinkOrDescendant(pathname, item.link, item.exact);
        // The sub-list's trunk is blue down to the active row and stops
        // at the last real row.
        const activeSubIndex = (item.subItems ?? []).findIndex(
          (s) =>
            !isDivider(s) &&
            isLinkOrDescendant(
              pathname,
              (s as NavItem).link,
              (s as NavItem).exact,
            ),
        );
        const lastSubIndex = (item.subItems ?? []).findLastIndex(
          (s) => !isDivider(s),
        );
        const isActiveParent = hasSub && activeSubIndex !== -1;

        // Group parents no longer show a combined count — a single
        // number on "Sales" merged orders and quotes into something
        // that pointed at nothing in particular. The per-item badges
        // inside the section already say which is which.
        const topBadge = hasSub ? null : getItemBadge(item);

        const isPermissionLocked = item.lockReason === "permission";
        const isPlanLocked = item.locked && !isPermissionLocked;

        // A module group synthesized under "More" (Sales tools, Payments,
        // Catalog, ...) reads as a plain static section header — same
        // text weight/color as a real nav item, no icon, no hover fill,
        // a thin rule underneath — rather than a full interactive nav
        // row, since it isn't really "a section" the way Sales or
        // Products is; it's just where these items happen to live while
        // unused/locked.
        // A soft blue fill marks where you are; the rest stay quiet text. An open parent whose child is active keeps
        // plain text — the child carries the tab — so only one row ever
        // looks selected.
        const topLevelClassName = item.isMoreGroup
          ? "flex cursor-pointer items-center justify-between px-3 py-2"
          : cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition-colors",
              item.locked
                ? cn(
                    "font-medium text-muted-foreground/60",
                    isPermissionLocked
                      ? "cursor-not-allowed"
                      : "cursor-pointer",
                  )
                : isActiveTopLevel
                  ? "cursor-pointer bg-primary/10 font-semibold text-primary"
                  : isActiveParent
                    ? "cursor-pointer font-semibold text-sidebar-foreground"
                    : "cursor-pointer font-medium text-sidebar-foreground/75 hover:bg-foreground/[0.05] hover:text-sidebar-foreground",
            );

        const iconClassName = cn(
          "flex shrink-0 [&_svg]:size-5",
          isActiveTopLevel ? "text-primary" : "text-muted-foreground",
          isActiveParent && "text-sidebar-foreground",
        );

        const TopLevelContent = item.isMoreGroup ? (
          <div className={topLevelClassName}>
            <span className="text-[13px] font-medium text-muted-foreground">
              {item.title}
            </span>
            <ChevronDown
              size={14}
              className={`text-muted-foreground/50 transition-transform ${
                isSectionOpen ? "rotate-180" : ""
              }`}
            />
          </div>
        ) : (
          <div className={topLevelClassName}>
            <span className={iconClassName}>{item.icon}</span>
            {/* Badge moved out of the title span and into this trailing
                slot, alongside the chevron/lock — flush against the
                row's right edge rather than crowding the label, to
                match the rest of the app's list rows (see the sidebar
                store switcher / notification patterns). */}
            <span className="flex w-full items-center justify-between">
              <span className="flex items-center gap-2">{item.title}</span>
              <span className="flex items-center gap-2">
                {topBadge && !item.locked ? (
                  // rounded-md, not the shared Badge's default pill —
                  // matches the boxy count shown in the reference image
                  // rather than the rest of the app's status pills,
                  // which this isn't (it's a count, not a state).
                  <Badge className="h-5 min-w-5 justify-center rounded-full px-1.5 text-[11px] tabular-nums">
                    {topBadge}
                  </Badge>
                ) : null}
                {isPlanLocked ? (
                  <Lock size={12} className="text-muted-foreground/50" />
                ) : hasSub ? (
                  <ChevronDown
                    size={14}
                    className={`text-muted-foreground/50 transition-transform ${
                      isSectionOpen ? "rotate-180" : ""
                    }`}
                  />
                ) : null}
              </span>
            </span>
          </div>
        );

        return (
          <motion.div
            key={`${item.title}-${index}`}
            ref={
              hasSub
                ? (el: HTMLDivElement | null) => {
                    sectionRefs.current.set(item.title, el);
                  }
                : undefined
            }
            custom={index}
            initial="hidden"
            animate="visible"
            variants={navItemVariants}
          >
            {isPermissionLocked ? (
              <div className="block">{TopLevelContent}</div>
            ) : isPlanLocked && isEnterpriseLocked(item) ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <a
                    href={`mailto:${ENTERPRISE_CONTACT_EMAIL}`}
                    className="block"
                  >
                    {TopLevelContent}
                  </a>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {lockTooltipText(item)}
                </TooltipContent>
              </Tooltip>
            ) : isPlanLocked ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href={`/billing/plans${item.requiredPlan ? `?required=${item.requiredPlan}` : ""}`}
                    className="block"
                  >
                    {TopLevelContent}
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {lockTooltipText(item)}
                </TooltipContent>
              </Tooltip>
            ) : hasSub ? (
              <button
                type="button"
                onClick={() => toggleSection(item.title)}
                className="block w-full text-left"
              >
                {TopLevelContent}
              </button>
            ) : item.link ? (
              <Link href={item.link} className="block" onClick={onNavigate}>
                {TopLevelContent}
              </Link>
            ) : (
              <div>{TopLevelContent}</div>
            )}

            <AnimatePresence initial={false}>
              {hasSub && isSectionOpen && (
                <motion.div
                  key={`${item.title}-sub`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeInOut" }}
                  style={{ overflow: "hidden" }}
                >
                  {/* A branching tree under the parent's icon: a trunk
                      runs down and each row curves off it. The way to the
                      active page — the trunk above it and its own curve —
                      is blue, so the path from section to page reads at a
                      glance. */}
                  <div className="mt-0.5 mb-1 ml-[21px]">
                    <ul className="flex flex-col gap-0.5">
                      {item.subItems!.map((sub, subIndex) => {
                        const trunk = (
                          <span
                            aria-hidden
                            className={cn(
                              "absolute top-0 -bottom-0.5 left-0 w-px",
                              subIndex < activeSubIndex
                                ? BRANCH_BLUE.bg
                                : BRANCH_GREY.bg,
                            )}
                          />
                        );
                        if (isDivider(sub)) {
                          return (
                            <li
                              key={sub.name ?? sub.title}
                              className="relative py-3 pl-4 text-xs font-medium text-muted-foreground"
                            >
                              {subIndex < lastSubIndex && trunk}
                              {sub.name ?? sub.title}
                            </li>
                          );
                        }
                        const isActiveSub = isLinkOrDescendant(
                          pathname,
                          sub.link,
                          sub.exact,
                        );
                        const subBadge = getItemBadge(sub);
                        return (
                          <motion.li
                            key={sub.link ?? sub.title}
                            custom={subIndex}
                            initial="hidden"
                            animate="visible"
                            variants={subItemVariants}
                            className="relative pl-3"
                          >
                            {/* The last row ends the trunk with a └. */}
                            {subIndex < lastSubIndex && trunk}
                            <span
                              aria-hidden
                              className={cn(
                                "absolute top-0 left-0 h-1/2 w-2.5 rounded-bl-lg border-b border-l",
                                isActiveSub
                                  ? BRANCH_BLUE.border
                                  : BRANCH_GREY.border,
                              )}
                            />
                            {sub.lockReason === "permission" ? (
                              <div className="flex cursor-not-allowed items-center justify-between rounded-md px-3 py-1.5 text-[13.5px] font-medium text-muted-foreground/60">
                                <span>{sub.title}</span>
                              </div>
                            ) : sub.locked &&
                              isEnterpriseLocked(sub as NavItem) ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <a
                                    href={`mailto:${ENTERPRISE_CONTACT_EMAIL}`}
                                    className="flex items-center justify-between rounded-md px-3 py-1.5 text-[13.5px] font-medium text-muted-foreground/60 transition-colors hover:bg-foreground/[0.05]"
                                  >
                                    <span>{sub.title}</span>
                                    <Lock
                                      size={11}
                                      className="text-muted-foreground/40"
                                    />
                                  </a>
                                </TooltipTrigger>
                                <TooltipContent side="right">
                                  {lockTooltipText(sub as NavItem)}
                                </TooltipContent>
                              </Tooltip>
                            ) : sub.locked ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Link
                                    href={`/billing/plans${sub.requiredPlan ? `?required=${sub.requiredPlan}` : ""}`}
                                    className="flex items-center justify-between rounded-md px-3 py-1.5 text-[13.5px] font-medium text-muted-foreground/60 transition-colors hover:bg-foreground/[0.05]"
                                  >
                                    <span>{sub.title}</span>
                                    <Lock
                                      size={11}
                                      className="text-muted-foreground/40"
                                    />
                                  </Link>
                                </TooltipTrigger>
                                <TooltipContent side="right">
                                  {lockTooltipText(sub as NavItem)}
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              <Link
                                href={sub.link!}
                                onClick={onNavigate}
                                className={cn(
                                  "flex items-center justify-between rounded-md px-3 py-1.5 text-[13.5px] transition-colors",
                                  isActiveSub
                                    ? "bg-primary/10 font-semibold text-primary"
                                    : "font-medium text-sidebar-foreground/70 hover:bg-foreground/[0.05] hover:text-sidebar-foreground",
                                )}
                              >
                                <span>{sub.title}</span>
                                {/* Trailing slot, matching the top-level
                                    row above — the count sits flush at
                                    the row's right edge via the Link's
                                    own justify-between instead of
                                    crowding the label. */}
                                {subBadge ? (
                                  <Badge className="h-5 min-w-5 justify-center rounded-full px-1.5 text-[11px] tabular-nums">
                                    {subBadge}
                                  </Badge>
                                ) : null}
                              </Link>
                            )}
                          </motion.li>
                        );
                      })}
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </>
  );
}

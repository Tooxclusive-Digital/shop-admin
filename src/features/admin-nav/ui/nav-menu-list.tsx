"use client";

import { AnimatePresence, motion, Variants } from "framer-motion";
import Link from "next/link";
import { ChevronDown, ChevronRight, Lock, Plus } from "lucide-react";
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
  isEnterpriseLocked,
  isLinkOrDescendant,
  lockTooltipText,
} from "../hooks/use-admin-nav-menu";

// The stagger is indexed by position in the whole menu, so without a cap
// a row near the bottom waits on every row above it — at index 15+ that
// was most of a second of nothing before it appeared. Capped so the
// last row starts within ~200ms while the cascade is still visible near
// the top.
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
  mode = "accordion",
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
  /**
   * accordion: groups fold open one at a time (the settings list).
   * sections: every row opens its page, and a row's other pages show
   * under it while you're in that section, with no chevrons (the main
   * nav and the phone's More sheet).
   */
  mode?: "accordion" | "sections";
}) {
  const sections = mode === "sections";
  // `contents`: no box of its own, so the rows stay direct items of the
  // list around them; it only carries the sidebar's text sizes.
  return (
    <div className="sidebar-text contents">
      {filteredMenu.map((item, index) => {
        if (isDivider(item)) {
          const label = item.name ?? item.title;

          // Untitled: a small gap between parts of the menu (Inventory
          // and Analytics, at a store with bookings), no rule.
          if (!item.title) {
            return <div key={label} aria-hidden className="h-4" />;
          }

          // A heading that opens a page: "Plugins ›", as Shopify's
          // "Apps ›".
          if (item.link) {
            return (
              <motion.div
                key={label}
                custom={index}
                initial="hidden"
                animate="visible"
                variants={navItemVariants}
                className="px-1.5 pt-5 pb-1"
              >
                <Link
                  href={item.link}
                  onClick={onNavigate}
                  className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {item.title}
                  <ChevronRight className="size-3.5" aria-hidden />
                </Link>
              </motion.div>
            );
          }

          return (
            <motion.div
              key={label}
              custom={index}
              initial="hidden"
              animate="visible"
              variants={navItemVariants}
              className="px-3 pt-5 pb-1 text-[12px] font-medium text-muted-foreground"
            >
              {item.title}
            </motion.div>
          );
        }

        const hasSub = Boolean(item.subItems?.length);
        const subs = (item.subItems ?? []).filter(
          (s) => !isDivider(s),
        ) as NavItem[];
        const activeSub = subs.some((s) =>
          isLinkOrDescendant(pathname, s.link, s.exact),
        );

        // Sales CRM: a filled panel whose pages show while you're in it,
        // like any section. A locked one (plan or permission) is drawn as
        // a plain locked row below, like any other.
        if (item.panel && !item.locked) {
          return (
            <NavPanel
              key={`${item.title}-${index}`}
              item={item}
              subs={subs}
              index={index}
              pathname={pathname}
              getItemBadge={getItemBadge}
              onNavigate={onNavigate}
            />
          );
        }
        // Sections: you're in a row's section on its own page or any page
        // under it, and that's when its pages show. Accordion: when opened.
        const inSection =
          activeSub || isLinkOrDescendant(pathname, item.link, item.exact);
        const isSectionOpen =
          hasSub && (sections ? inSection : openSection === item.title);
        // The row itself is the tab only on its own page, not one under it.
        const isActiveTopLevel =
          (!hasSub || (sections && !!item.link)) &&
          !activeSub &&
          isLinkOrDescendant(pathname, item.link, item.exact);
        const isActiveParent = hasSub && activeSub;
        // Where a row goes: its own page, or (a row without one) the
        // first page under it that can be opened.
        const href =
          item.link ??
          (sections ? subs.find((s) => !s.locked && s.link)?.link : undefined);

        // Accordion groups show no combined count. In sections mode the
        // groups hold one kind of thing (Inventory: dispatches; Sales CRM:
        // follow-ups), so a tucked-away section carries its pages' counts
        // and nothing waiting is hidden.
        const ownBadge = getItemBadge(item) ?? 0;
        const tuckedBadge =
          sections && hasSub && !isSectionOpen
            ? subs.reduce((n, s) => n + (getItemBadge(s) ?? 0), 0)
            : 0;
        const topBadge = hasSub
          ? sections
            ? ownBadge + tuckedBadge || null
            : null
          : getItemBadge(item);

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
          ? "flex cursor-pointer items-center justify-between px-3 py-[5px]"
          : cn(
              "flex items-center gap-3 rounded-lg px-3 py-[5px] text-[13px] transition-colors",
              item.locked
                ? cn(
                    "font-medium text-muted-foreground/60",
                    isPermissionLocked
                      ? "cursor-not-allowed"
                      : "cursor-pointer",
                  )
                : isActiveTopLevel
                  ? // 2px more above and below, the list held still by
                    // the negative margin (Tyler, 2026-12-06).
                    "-my-0.5 cursor-pointer bg-primary/10 py-[7px] font-semibold text-primary"
                  : isActiveParent
                    ? "cursor-pointer font-semibold text-sidebar-foreground"
                    : "cursor-pointer font-medium text-sidebar-foreground/75 hover:bg-foreground/[0.05] hover:text-sidebar-foreground",
            );

        const iconClassName = cn(
          "flex shrink-0 [&_svg]:size-[18px]",
          isActiveTopLevel ? "text-primary" : "text-muted-foreground",
          isActiveParent && "text-sidebar-foreground",
        );

        const TopLevelContent = item.isMoreGroup ? (
          <div className={topLevelClassName}>
            <span className="text-[12.5px] font-medium text-muted-foreground">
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
                ) : hasSub && !sections ? (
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
            ) : hasSub && !sections ? (
              <button
                type="button"
                onClick={() => toggleSection(item.title)}
                className="block w-full text-left"
              >
                {TopLevelContent}
              </button>
            ) : href ? (
              <Link
                href={href}
                className="block"
                onClick={() => onNavigate?.()}
              >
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
                  {/* The guide line sits under the parent's icon; the
                      active child lights its stretch of it in blue. */}
                  <div className="relative mt-0.5 mb-1 ml-[21px]">
                    <div className="absolute top-1 bottom-1 left-0 w-px bg-sidebar-border" />
                    <ul className="flex flex-col gap-0.5">
                      {item.subItems!.map((sub, subIndex) => {
                        if (isDivider(sub)) {
                          return (
                            <li
                              key={sub.name ?? sub.title}
                              className="py-3 pl-4 text-[12px] font-medium text-muted-foreground"
                            >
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
                            className={cn(
                              "relative pl-3",
                              isActiveSub &&
                                "before:absolute before:top-1.5 before:bottom-1.5 before:left-0 before:w-0.5 before:-translate-x-[0.5px] before:rounded-full before:bg-primary",
                            )}
                          >
                            {sub.lockReason === "permission" ? (
                              <div className="flex cursor-not-allowed items-center justify-between rounded-md px-3 py-1 text-[13px] font-medium text-muted-foreground/60">
                                <span>{sub.title}</span>
                              </div>
                            ) : sub.locked &&
                              isEnterpriseLocked(sub as NavItem) ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <a
                                    href={`mailto:${ENTERPRISE_CONTACT_EMAIL}`}
                                    className="flex items-center justify-between rounded-md px-3 py-1 text-[13px] font-medium text-muted-foreground/60 transition-colors hover:bg-foreground/5"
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
                                    className="flex items-center justify-between rounded-md px-3 py-1 text-[13px] font-medium text-muted-foreground/60 transition-colors hover:bg-foreground/5"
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
                                  "flex items-center justify-between rounded-md px-3 py-1 text-[13px] transition-colors",
                                  isActiveSub
                                    ? "-my-0.5 bg-primary/10 py-1.5 font-semibold text-primary"
                                    : "font-medium text-sidebar-foreground/70 hover:bg-foreground/5 hover:text-sidebar-foreground",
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
    </div>
  );
}

/**
 * Sales CRM in the sidebar: a softly filled panel, its name and icon in
 * the brand blue, and a "+" for a new deal (the pipeline's quick-add).
 * Its pages are tucked under it and open while you're in Sales CRM, the
 * way every other section works (Tyler, 2026-12-01: "not showing it
 * full"); while tucked, the header carries their count, so a follow-up
 * due is never hidden. The page you're on is a white chip within the
 * fill, so it still reads as the one selected thing.
 */
function NavPanel({
  item,
  subs,
  index,
  pathname,
  getItemBadge,
  onNavigate,
}: {
  item: NavItem;
  subs: NavItem[];
  index: number;
  pathname: string;
  getItemBadge: (item: NavItem) => number | null;
  onNavigate?: () => void;
}) {
  const href =
    item.link ?? subs.find((s) => !s.locked && s.link)?.link ?? undefined;
  const inSection =
    isLinkOrDescendant(pathname, item.link, item.exact) ||
    subs.some((s) => isLinkOrDescendant(pathname, s.link, s.exact));
  const tuckedBadge = inSection
    ? 0
    : subs.reduce((n, s) => n + (s.locked ? 0 : (getItemBadge(s) ?? 0)), 0);
  const header = (
    <>
      <span className="flex shrink-0 [&_svg]:size-[18px]">
        {item.panelIcon ?? item.icon}
      </span>
      <span className="flex-1 truncate">{item.title}</span>
      {tuckedBadge ? (
        <Badge className="h-5 min-w-5 justify-center rounded-full px-1.5 text-[11px] tabular-nums">
          {tuckedBadge}
        </Badge>
      ) : null}
    </>
  );
  const headerClass =
    "flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-[5px] text-[13px] font-semibold text-primary";
  // Icons 2px smaller than the header's, with 2px more gap, so the page
  // names line up under "Sales CRM".
  const rowClass =
    "flex items-center gap-3.5 rounded-lg px-2 py-[5px] text-[13px] transition-colors";
  const rowIcon = "flex shrink-0 [&_svg]:size-4";

  return (
    <motion.div
      custom={index}
      initial="hidden"
      animate="visible"
      variants={navItemVariants}
      className="my-1 rounded-xl border border-primary/15 bg-primary/[0.06] p-1"
    >
      <div className="flex items-center gap-1">
        {href ? (
          <Link
            href={href}
            onClick={() => onNavigate?.()}
            className={cn(
              headerClass,
              "transition-colors hover:bg-primary/[0.06]",
            )}
          >
            {header}
          </Link>
        ) : (
          <div className={headerClass}>{header}</div>
        )}
        {item.quickAdd ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                href={item.quickAdd.href}
                onClick={() => onNavigate?.()}
                aria-label={item.quickAdd.label}
                className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] text-primary transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <Plus className="size-3.5" aria-hidden />
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right">{item.quickAdd.label}</TooltipContent>
          </Tooltip>
        ) : null}
      </div>

      <AnimatePresence initial={false}>
        {inSection && (
          <motion.ul
            key="pages"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            style={{ overflow: "hidden" }}
            className="mt-0.5 flex flex-col gap-0.5"
          >
            {subs.map((sub, subIndex) => {
              const active = isLinkOrDescendant(pathname, sub.link, sub.exact);
              const badge = sub.locked ? null : getItemBadge(sub);
              const icon = (
                <span
                  className={cn(
                    rowIcon,
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {sub.icon}
                </span>
              );
              return (
                <motion.li
                  key={sub.link ?? sub.title}
                  custom={subIndex}
                  initial="hidden"
                  animate="visible"
                  variants={subItemVariants}
                >
                  {sub.lockReason === "permission" ? (
                    <div
                      className={cn(
                        rowClass,
                        "cursor-not-allowed font-medium text-muted-foreground/60",
                      )}
                    >
                      {icon}
                      <span className="truncate">{sub.title}</span>
                    </div>
                  ) : sub.locked ? (
                    <Link
                      href={`/billing/plans${sub.requiredPlan ? `?required=${sub.requiredPlan}` : ""}`}
                      className={cn(
                        rowClass,
                        "font-medium text-muted-foreground/60 hover:bg-primary/[0.06]",
                      )}
                    >
                      {icon}
                      <span className="flex-1 truncate">{sub.title}</span>
                      <Lock size={11} className="text-muted-foreground/40" />
                    </Link>
                  ) : (
                    <Link
                      href={sub.link!}
                      onClick={() => onNavigate?.()}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        rowClass,
                        active
                          ? "-my-0.5 bg-background py-[7px] font-semibold text-primary shadow-sm ring-1 ring-primary/10 dark:bg-white/[0.08] dark:ring-0"
                          : "font-medium text-sidebar-foreground/75 hover:bg-primary/[0.06] hover:text-sidebar-foreground",
                      )}
                    >
                      {icon}
                      <span className="flex-1 truncate">{sub.title}</span>
                      {badge ? (
                        <Badge className="h-5 min-w-5 justify-center rounded-full px-1.5 text-[11px] tabular-nums">
                          {badge}
                        </Badge>
                      ) : null}
                    </Link>
                  )}
                </motion.li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

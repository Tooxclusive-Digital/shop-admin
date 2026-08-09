/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { AnimatePresence, motion, Variants } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Lock } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import {
  filterMenu,
  flattenSingleSubMenus,
  isDivider,
  main,
  type BadgeKey,
  type MenuItem,
  type NavItem,
} from "../config/admin-nav.config";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Badge } from "@/shared/ui/badge";
import { useOrdersTotalCount } from "@/features/orders/hooks/use-orders-total-count";
import { useQuotesTotalCount } from "@/features/quotes/hooks/use-quotes-total-count";
import { useDispatchesCount } from "@/features/inventory/dispatches/hooks/use-dispatches-count";
import { useServices } from "@/features/booking/services/hooks/use-services";
import { useStoreThemeStatusWithId } from "@/features/online-store/core/hooks/use-store-theme-status";
import { ANDREA_THEME_ID } from "@/features/online-store/customiser/ui/customiser-sidebar";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import {
  describeRequiredPlan,
  planHasFeature,
  type PlanName,
} from "@/features/subscription/config/plan-features.map";

const TOPBAR_HEIGHT = "3.5rem";

const isLinkOrDescendant = (pathname: string, link?: string, exact?: boolean) =>
  !!link &&
  (exact
    ? pathname === link
    : pathname === link || pathname.startsWith(link + "/"));

const navItemVariants: Variants = {
  hidden: { opacity: 0, x: -6 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.04, duration: 0.2, ease: "easeOut" as const },
  }),
};

const subItemVariants: Variants = {
  hidden: { opacity: 0, x: -4 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.03, duration: 0.15, ease: "easeOut" as const },
  }),
};

function lockTooltipText(item: NavItem) {
  if (item.lockReason === "suspended") return "Renew your subscription to unlock";
  return `Requires the ${describeRequiredPlan(item.requiredPlan as PlanName)}`;
}

// Bookings is vertical-specific (only services/appointment merchants use
// it) — it stays low in the list by default so it doesn't clutter the nav
// for everyone else who's entitled to it but doesn't use it, and only
// gets promoted to sit next to Products once the merchant has actually
// set up a service (a real usage signal, not just plan entitlement).
function promoteBookingsIfInUse(
  menu: MenuItem[],
  hasServices: boolean,
): MenuItem[] {
  if (!hasServices) return menu;

  const bookingsIndex = menu.findIndex(
    (item) => !isDivider(item) && item.title === "Bookings",
  );
  const productsIndex = menu.findIndex(
    (item) => !isDivider(item) && item.title === "Products",
  );
  if (bookingsIndex === -1 || productsIndex === -1) return menu;
  if (bookingsIndex <= productsIndex) return menu; // already promoted

  const next = [...menu];
  const [bookings] = next.splice(bookingsIndex, 1);
  next.splice(productsIndex + 1, 0, bookings);
  return next;
}

export default function AdminSidebar() {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const axios = useAxiosAuth();
  const pathname = usePathname();

  const userPermissions = useMemo(() => session?.permissions ?? [], [session]);
  const canReadOrders = userPermissions.includes("orders.read");
  const canReadQuotes = userPermissions.includes("quotes.read");
  const canReadInventory = userPermissions.includes("inventory.read");

  const { data: ordersCount = 0 } = useOrdersTotalCount(
    session,
    axios,
    activeStoreId,
    canReadOrders,
  );
  const { data: quotesCount = 0 } = useQuotesTotalCount(
    session,
    axios,
    activeStoreId,
    canReadQuotes,
  );
  const { data: dispatchesCount = 0 } = useDispatchesCount(
    session,
    axios,
    activeStoreId,
    canReadInventory,
  );
  const { data: subscription } = useGetMySubscription(session, axios);

  const planName =
    subscription?.status === "trialing"
      ? "Pro"
      : (subscription?.plan.name ?? "Free");

  // Only fetch when the plan could even show Bookings — avoids a wasted
  // request for merchants who'll never see the section regardless.
  const canUseBookings = planHasFeature(planName, "bookings");
  const { services: bookingServices } = useServices(
    canUseBookings ? session : null,
    canUseBookings ? activeStoreId : null,
  );
  const hasServices = bookingServices.length > 0;

  // Booking UI is shared/theme-agnostic feature code, but it's only been
  // verified to look right on Andrea's storefront layout (and the
  // customiser's Services-hero editor is Andrea-only too) — hide the nav
  // entry point on other themes rather than send merchants into an
  // unpolished flow. This is a hide, not a plan-style "locked" state,
  // since switching themes isn't a purchase a merchant can make from here.
  const { data: themeStatus } = useStoreThemeStatusWithId(
    session,
    axios,
    activeStoreId ?? "",
  );
  const isAndreaTheme = themeStatus?.themeId === ANDREA_THEME_ID;

  const menuForTheme = useMemo(
    () =>
      isAndreaTheme
        ? main
        : main.filter((item) => isDivider(item) || item.title !== "Bookings"),
    [isAndreaTheme],
  );

  const filteredMenu = useMemo(
    () =>
      promoteBookingsIfInUse(
        flattenSingleSubMenus(
          filterMenu(menuForTheme, userPermissions, planName, subscription),
        ),
        hasServices,
      ),
    [menuForTheme, userPermissions, planName, subscription, hasServices],
  );

  // ── Badge counts keyed by BadgeKey ────────────────────────
  const badgeCounts: Record<BadgeKey, number> = useMemo(
    () => ({
      ordersCount: canReadOrders ? ordersCount : 0,
      quotesCount: canReadQuotes ? quotesCount : 0,
      dispatchesCount: canReadInventory ? dispatchesCount : 0,
    }),
    [
      canReadOrders,
      ordersCount,
      canReadQuotes,
      quotesCount,
      canReadInventory,
      dispatchesCount,
    ],
  );

  const getItemBadge = (item: NavItem): number | null => {
    if (!item.badgeKey) return null;
    const count = badgeCounts[item.badgeKey];
    return count > 0 ? count : null;
  };

  // ── Active section tracking ───────────────────────────────
  const activeSectionTitle = useMemo(() => {
    for (const item of filteredMenu) {
      if (isDivider(item)) continue;
      const hasActiveSub = (item.subItems ?? []).some(
        (s) =>
          !isDivider(s) &&
          isLinkOrDescendant(
            pathname,
            (s as NavItem).link,
            (s as NavItem).exact,
          ),
      );
      if (hasActiveSub) return item.title;
    }
    return null;
  }, [filteredMenu, pathname]);

  const [openSection, setOpenSection] = useState<string | null>(
    activeSectionTitle,
  );

  useEffect(() => {
    if (activeSectionTitle) {
      setOpenSection(activeSectionTitle);
      return;
    }
    const activeTopNoSub = filteredMenu.find(
      (m) =>
        !isDivider(m) &&
        !(m as NavItem).subItems?.length &&
        isLinkOrDescendant(pathname, (m as NavItem).link, (m as NavItem).exact),
    );
    if (activeTopNoSub) setOpenSection(null);
  }, [activeSectionTitle, filteredMenu, pathname]);

  const toggleSection = (title: string) =>
    setOpenSection((prev) => (prev === title ? null : title));

  return (
    <aside
      className="md:fixed hidden left-0 z-40 bg-white border-r p-2 md:flex flex-col overflow-y-auto no-scrollbar w-[210px]"
      style={{
        top: TOPBAR_HEIGHT,
        height: `calc(100dvh - ${TOPBAR_HEIGHT})`,
        WebkitOverflowScrolling: "touch",
        overscrollBehavior: "contain",
      }}
    >
      <nav className="flex-1 min-h-0 mt-2 space-y-1">
        {filteredMenu.map((item, index) => {
          if (isDivider(item)) {
            return (
              <motion.div
                key={item.name ?? item.title}
                custom={index}
                initial="hidden"
                animate="visible"
                variants={navItemVariants}
                className="px-2 pt-4 pb-1 text-[10px] uppercase tracking-wide text-muted-foreground"
              >
                {item.name ?? item.title}
              </motion.div>
            );
          }

          const hasSub = Boolean(item.subItems?.length);
          const isSectionOpen = hasSub && openSection === item.title;
          const isActiveTopLevel =
            !hasSub && isLinkOrDescendant(pathname, item.link, item.exact);
          const isActiveParent =
            hasSub &&
            (item.subItems ?? []).some(
              (s) =>
                !isDivider(s) &&
                isLinkOrDescendant(
                  pathname,
                  (s as NavItem).link,
                  (s as NavItem).exact,
                ),
            );

          // Group parents no longer show a combined count — a single
          // number on "Sales" merged orders and quotes into something
          // that pointed at nothing in particular. The per-item badges
          // inside the section already say which is which.
          const topBadge = hasSub ? null : getItemBadge(item);

          const isPermissionLocked = item.lockReason === "permission";
          const isPlanLocked = item.locked && !isPermissionLocked;

          const topLevelClassName = `flex items-center gap-2 px-2 py-[8px] rounded transition-colors ${
            item.locked
              ? `text-muted-foreground/60 font-semibold ${isPermissionLocked ? "cursor-not-allowed" : "cursor-pointer"}`
              : `cursor-pointer ${
                  isActiveTopLevel || isActiveParent
                    ? "text-primary font-extrabold"
                    : "hover:bg-muted font-semibold text-gray-500"
                }`
          }`;

          const TopLevelContent = (
            <div className={topLevelClassName}>
              {item.icon}
              <span className="flex items-center justify-between w-full text-[14px]">
                <span className="flex items-center gap-2">
                  {item.title}
                  {topBadge && !item.locked ? (
                    <Badge className="h-5 px-2 text-xs">{topBadge}</Badge>
                  ) : null}
                </span>
                {isPlanLocked ? (
                  <Lock size={12} className="text-muted-foreground/50" />
                ) : null}
              </span>
            </div>
          );

          return (
            <motion.div
              key={`${item.title}-${index}`}
              custom={index}
              initial="hidden"
              animate="visible"
              variants={navItemVariants}
            >
              {isPermissionLocked ? (
                <div className="block">{TopLevelContent}</div>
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
                <Link href={item.link} className="block">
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
                    <div className="relative ml-[18px] mt-1 mb-1">
                      <div className="absolute left-0 w-px top-1 bottom-1 bg-border" />
                      <ul className="space-y-0.5">
                        {item.subItems!.map((sub, subIndex) => {
                          if (isDivider(sub)) {
                            return (
                              <li
                                key={sub.name ?? sub.title}
                                className="pl-4 py-4 text-[10px] uppercase tracking-wide text-muted-foreground"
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
                              className="pl-3"
                            >
                              {sub.lockReason === "permission" ? (
                                <div className="flex items-center justify-between px-3 py-2 text-sm font-medium rounded cursor-not-allowed text-muted-foreground/60">
                                  <span>{sub.title}</span>
                                </div>
                              ) : sub.locked ? (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Link
                                      href={`/billing/plans${sub.requiredPlan ? `?required=${sub.requiredPlan}` : ""}`}
                                      className="flex items-center justify-between px-3 py-2 text-sm font-medium transition-colors rounded hover:bg-muted/50 text-muted-foreground/60"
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
                                  className={`flex items-center justify-between px-3 py-2 text-sm rounded transition-colors ${
                                    isActiveSub
                                      ? "text-primary font-bold bg-primary/5"
                                      : "hover:bg-muted text-black/70 font-medium"
                                  }`}
                                >
                                  <span className="flex items-center gap-2">
                                    {sub.title}
                                    {subBadge ? (
                                      <Badge className="h-5 px-2 text-xs">
                                        {subBadge}
                                      </Badge>
                                    ) : null}
                                  </span>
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
      </nav>
    </aside>
  );
}

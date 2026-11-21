"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ChevronLeft, PanelLeftClose } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { isRailPath } from "../config/nav-rail";
import { setRailExpanded } from "../hooks/rail-expanded";
import {
  LAST_PAGE_OUTSIDE_SETTINGS_KEY,
  useAdminNavMenu,
} from "../hooks/use-admin-nav-menu";
import { NavMenuList } from "./nav-menu-list";
import { NavIconRail } from "./nav-icon-rail";
import { SidebarUserMenu } from "./sidebar-user-menu";
import { SidebarAgentLink, SidebarSettingsLink } from "./sidebar-settings-link";
import { RailToggle } from "./rail-toggle";
import { SidebarSearch } from "./sidebar-search";
import {
  SIDEBAR_WIDTH_PX,
  SIDEBAR_WIDTH_ICON_ONLY_PX,
} from "../config/nav-rail";

export default function AdminSidebar() {
  const { data: session } = useSession();
  const {
    pathname,
    filteredMenu,
    getItemBadge,
    openSection,
    toggleSection,
    sectionRefs,
    rail,
    inSettings,
    settingsMenu,
    openLinks,
    agentLink,
  } = useAdminNavMenu();

  return (
    <AdminSidebarView
      pathname={pathname}
      filteredMenu={filteredMenu}
      getItemBadge={getItemBadge}
      openSection={openSection}
      toggleSection={toggleSection}
      sectionRefs={sectionRefs}
      rail={rail}
      inSettings={inSettings}
      settingsMenu={settingsMenu}
      openLinks={openLinks}
      agentLink={agentLink}
      // Search covers customers and money: owners and managers, as before.
      canSearch={
        session?.user?.role === "owner" || session?.user?.role === "manager"
      }
      user={{
        name: session?.user?.firstName,
        email: session?.user?.email,
        avatar: session?.user?.avatar || "",
      }}
    />
  );
}

type AdminSidebarViewProps = Pick<
  ReturnType<typeof useAdminNavMenu>,
  | "pathname"
  | "filteredMenu"
  | "getItemBadge"
  | "openSection"
  | "toggleSection"
  | "sectionRefs"
  | "rail"
  | "inSettings"
  | "settingsMenu"
  | "agentLink"
> & {
  user: { name?: string | null; email?: string | null; avatar: string };
  /** Links this person can open, for the guided tours they're offered. */
  openLinks?: readonly string[];
  /** Search (⌘K) at the top of the menu. */
  canSearch?: boolean;
};

/**
 * The sidebar's markup, free of the session and nav queries — AdminSidebar
 * supplies the menu and user, so this can also be rendered with a known
 * menu (a design preview, a test) without signing in.
 */
export function AdminSidebarView({
  pathname,
  filteredMenu,
  getItemBadge,
  openSection,
  toggleSection,
  sectionRefs,
  rail,
  inSettings,
  settingsMenu,
  user,
  openLinks,
  agentLink,
  canSearch = false,
}: AdminSidebarViewProps) {
  // The full menu opened over a rail page (Point of Sale), which can be
  // put back to the rail from the same corner.
  const expandedOverRail = !rail && !inSettings && isRailPath(pathname);
  // Fade at the top/bottom edge only shows while there's actually more
  // content to scroll toward in that direction — same behavior a
  // scroll-shadow package gives you, done here with a scroll listener
  // instead of adding a dependency for one element. Desktop-only visual
  // detail, kept local to this component rather than the shared hook.
  const navRef = useRef<HTMLElement>(null);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const updateScrollShadows = () => {
    const el = navRef.current;
    if (!el) return;
    setCanScrollUp(el.scrollTop > 0);
    setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
  };

  // Swapping between the main nav and the settings list, or opening an
  // accordion, changes the list's height without any scrolling, so the
  // onScroll handler never fires and the bottom fade would be left
  // describing the previous length.
  useEffect(() => {
    updateScrollShadows();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inSettings, openSection]);

  const width = rail ? SIDEBAR_WIDTH_ICON_ONLY_PX : SIDEBAR_WIDTH_PX;

  return (
    <aside
      data-tour="admin-sidebar"
      // A very light wash of the brand blue, so the sidebar reads as the
      // frame around the page rather than more of the same white, with
      // the content area left pure white.
      className="sidebar-text md:fixed hidden left-0 top-0 z-40 h-dvh flex-col overflow-hidden border-r border-sidebar-border bg-background dark:bg-[color-mix(in_srgb,var(--primary)_2%,var(--background))] text-sidebar-foreground transition-[width] duration-150 md:flex"
      style={{
        width,
        WebkitOverflowScrolling: "touch",
        overscrollBehavior: "contain",
      }}
    >
      {/* Logo — sits at the very top of the sidebar now, rather than in a
          separate full-width top bar. The store switcher itself lives in
          the top nav (single switcher, not duplicated here). The rail
          shows the square icon mark (RailToggle) instead of squeezing
          the full wordmark in. */}
      {/* Exactly the top nav's height (48px), so the logo centres with
          the top nav's contents. Change one, change the other. No rule
          under it: the top nav has none either. */}
      <div className="shrink-0">
        <div
          className={`flex h-12 items-center gap-2 ${
            rail ? "justify-center px-2" : "justify-between pr-3 pl-6"
          }`}
        >
          {/* On a rail page the logo opens the full menu, and only that:
              a page's own panels (the AI Assistant's chats) have their
              own buttons (Tyler, 2026-11-17). */}
          {rail ? (
            <RailToggle
              label="Show full menu"
              hint="Opens the menu with names, until you leave the page."
              opens
              onClick={() => setRailExpanded(pathname)}
            />
          ) : (
            <>
              <Link href="/dashboard" className="flex items-center gap-2">
                {/* The wordmark is near-black, so dark mode swaps in the
                    light version (CSS only — no flash, no hydration
                    mismatch). */}
                <Image
                  src="/images/salescenta-logo.png"
                  alt="SalesCenta"
                  width={140}
                  height={28}
                  priority
                  className="h-[26px] w-auto dark:hidden"
                />
                <Image
                  src="/images/salescenta-logo-light.png"
                  alt="SalesCenta"
                  width={140}
                  height={28}
                  priority
                  className="hidden h-[26px] w-auto dark:block"
                />
              </Link>
              {expandedOverRail && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => setRailExpanded(null)}
                      aria-label="Collapse menu"
                      className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <PanelLeftClose className="size-[18px]" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right">Collapse menu</TooltipContent>
                </Tooltip>
              )}
            </>
          )}
        </div>
      </div>

      {canSearch && <SidebarSearch iconOnly={rail} />}

      <nav
        ref={navRef}
        onScroll={updateScrollShadows}
        className={`no-scrollbar flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pt-2 pb-8 ${
          rail ? "px-2" : "px-3"
        }`}
        style={{
          // Fades the edge toward transparent only while there's actually
          // more content to scroll toward in that direction — mirrors
          // what a scroll-shadow package does, without needing one.
          maskImage: `linear-gradient(to bottom, ${
            canScrollUp ? "transparent 0, black 24px" : "black 0"
          }, ${
            canScrollDown
              ? "black calc(100% - 24px), transparent 100%"
              : "black 100%"
          })`,
          WebkitMaskImage: `linear-gradient(to bottom, ${
            canScrollUp ? "transparent 0, black 24px" : "black 0"
          }, ${
            canScrollDown
              ? "black calc(100% - 24px), transparent 100%"
              : "black 100%"
          })`,
        }}
      >
        {inSettings ? (
          <>
            <SettingsBackLink />
            <NavMenuList
              filteredMenu={settingsMenu}
              pathname={pathname}
              getItemBadge={getItemBadge}
              openSection={openSection}
              toggleSection={toggleSection}
              sectionRefs={sectionRefs}
            />
          </>
        ) : rail ? (
          <NavIconRail
            filteredMenu={filteredMenu}
            pathname={pathname}
            getItemBadge={getItemBadge}
          />
        ) : (
          <NavMenuList
            mode="sections"
            filteredMenu={filteredMenu}
            pathname={pathname}
            getItemBadge={getItemBadge}
            openSection={openSection}
            toggleSection={toggleSection}
            sectionRefs={sectionRefs}
          />
        )}
      </nav>

      {/* Fixed footer — outside the scrollable nav so it always stays put
          at the bottom, regardless of menu length/scroll position. */}
      <div className="shrink-0 p-3">
        {agentLink && (
          <SidebarAgentLink
            name={agentLink.name}
            active={agentLink.active}
            iconOnly={rail}
          />
        )}
        <SidebarSettingsLink active={inSettings} iconOnly={rail} />
        <SidebarUserMenu
          name={user.name}
          email={user.email}
          avatar={user.avatar}
          iconOnly={rail}
          openLinks={openLinks}
        />
      </div>
    </aside>
  );
}

/**
 * The top row of the settings sidebar, and the way out of it: back to
 * the page the merchant was on before opening settings. A real link to
 * the dashboard underneath, so opening it in a new tab still works.
 */
function SettingsBackLink() {
  const router = useRouter();

  return (
    <Link
      href="/dashboard"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        let previous: string | null = null;
        try {
          previous = sessionStorage.getItem(LAST_PAGE_OUTSIDE_SETTINGS_KEY);
        } catch {
          // Storage unavailable: the link's own /dashboard applies.
        }
        if (previous) {
          e.preventDefault();
          router.push(previous);
        }
      }}
      className="mb-1 flex items-center gap-2 rounded-lg px-2 py-2 text-base font-semibold text-sidebar-foreground transition-colors hover:bg-foreground/[0.05]"
    >
      <ChevronLeft className="size-5 text-muted-foreground" />
      Settings
    </Link>
  );
}

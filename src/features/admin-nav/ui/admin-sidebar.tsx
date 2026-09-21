"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { useAdminNavMenu } from "../hooks/use-admin-nav-menu";
import { NavMenuList } from "./nav-menu-list";
import { NavIconRail } from "./nav-icon-rail";
import { SidebarUserMenu } from "./sidebar-user-menu";
import {
  SIDEBAR_WIDTH_PX,
  SIDEBAR_WIDTH_ICON_ONLY_PX,
} from "../config/sales-view";

export default function AdminSidebar() {
  const { data: session } = useSession();
  const {
    pathname,
    filteredMenu,
    getItemBadge,
    openSection,
    toggleSection,
    sectionRefs,
    showMore,
    toggleMore,
    salesView,
  } = useAdminNavMenu();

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

  // Expanding or collapsing "More" changes the list's height without any
  // scrolling, so the onScroll handler never fires and the bottom fade
  // would be left describing the previous length.
  useEffect(() => {
    updateScrollShadows();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMore]);

  const width = salesView ? SIDEBAR_WIDTH_ICON_ONLY_PX : SIDEBAR_WIDTH_PX;

  return (
    <aside
      data-tour="admin-sidebar"
      className="md:fixed hidden left-0 top-0 z-40 bg-white border-r p-2 md:flex flex-col overflow-hidden h-dvh transition-[width] duration-150"
      style={{
        width,
        WebkitOverflowScrolling: "touch",
        overscrollBehavior: "contain",
      }}
    >
      {/* Logo — sits at the very top of the sidebar now, rather than in a
          separate full-width top bar. The store switcher itself lives in
          the top nav (single switcher, not duplicated here). Sales view
          swaps in the square icon mark (logo.png) instead of squeezing
          the full wordmark into the narrow rail. */}
      <div className="shrink-0 pb-3">
        <div
          className={`flex items-center gap-2 px-2 py-3 ${
            salesView ? "justify-center" : "justify-between"
          }`}
        >
          <Link href="/dashboard" className="flex items-center gap-2">
            {salesView ? (
              <Image
                src="/images/logo.png"
                alt="SalesCenta"
                width={32}
                height={32}
                priority
              />
            ) : (
              <Image
                src="/images/salescenta-logo.png"
                alt="SalesCenta"
                width={140}
                height={28}
                priority
              />
            )}
          </Link>
        </div>

        <div className="mt-3 h-px bg-border" />
      </div>

      <nav
        ref={navRef}
        onScroll={updateScrollShadows}
        className="flex-1 min-h-0 mt-2 space-y-1 overflow-y-auto no-scrollbar pb-8"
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
        {salesView ? (
          <NavIconRail
            filteredMenu={filteredMenu}
            pathname={pathname}
            getItemBadge={getItemBadge}
          />
        ) : (
          <NavMenuList
            filteredMenu={filteredMenu}
            pathname={pathname}
            getItemBadge={getItemBadge}
            openSection={openSection}
            toggleSection={toggleSection}
            sectionRefs={sectionRefs}
            showMore={showMore}
            toggleMore={toggleMore}
          />
        )}
      </nav>

      {/* Fixed footer — outside the scrollable nav so it always stays put
          at the bottom, regardless of menu length/scroll position. */}
      <div className="shrink-0 border-t pt-1">
        <SidebarUserMenu
          name={session?.user?.firstName}
          email={session?.user?.email}
          avatar={session?.user?.avatar || ""}
          iconOnly={salesView}
        />
      </div>
    </aside>
  );
}

"use client";

import { useRef, useState } from "react";
import { useAdminNavMenu } from "../hooks/use-admin-nav-menu";
import { NavMenuList } from "./nav-menu-list";

const TOPBAR_HEIGHT = "3.5rem";

export default function AdminSidebar() {
  const { pathname, filteredMenu, getItemBadge, openSection, toggleSection, sectionRefs } =
    useAdminNavMenu();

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

  return (
    <aside
      data-tour="admin-sidebar"
      className="md:fixed hidden left-0 z-40 bg-white border-r p-2 md:flex flex-col overflow-hidden w-[255px]"
      style={{
        top: TOPBAR_HEIGHT,
        height: `calc(100dvh - ${TOPBAR_HEIGHT})`,
        WebkitOverflowScrolling: "touch",
        overscrollBehavior: "contain",
      }}
    >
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
            canScrollDown ? "black calc(100% - 24px), transparent 100%" : "black 100%"
          })`,
          WebkitMaskImage: `linear-gradient(to bottom, ${
            canScrollUp ? "transparent 0, black 24px" : "black 0"
          }, ${
            canScrollDown ? "black calc(100% - 24px), transparent 100%" : "black 100%"
          })`,
        }}
      >
        <NavMenuList
          filteredMenu={filteredMenu}
          pathname={pathname}
          getItemBadge={getItemBadge}
          openSection={openSection}
          toggleSection={toggleSection}
          sectionRefs={sectionRefs}
        />
      </nav>
    </aside>
  );
}

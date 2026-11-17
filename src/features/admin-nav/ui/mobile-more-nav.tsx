"use client";

import * as React from "react";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/sheet";
import { FiMoreHorizontal } from "react-icons/fi";
import { useAdminNavMenu } from "../hooks/use-admin-nav-menu";
import { NavMenuList } from "./nav-menu-list";
import { SidebarAgentLink, SidebarSettingsLink } from "./sidebar-settings-link";

/**
 * The mobile bottom-nav "More" sheet — now built from the exact same
 * useAdminNavMenu + NavMenuList as the desktop sidebar, so it can never
 * again show a different set of sections (previously it computed its own
 * simplified menu with no plan/permission locking and no Bookings
 * visibility gate, which is how Bookings ended up visible here for
 * companies that don't have it enabled).
 */
export function MobileMoreNav() {
  const [moreOpen, setMoreOpen] = React.useState(false);
  const {
    pathname,
    filteredMenu,
    getItemBadge,
    openSection,
    toggleSection,
    sectionRefs,
    inSettings,
    agentLink,
  } = useAdminNavMenu();

  return (
    <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="flex flex-col items-center justify-center gap-1 py-2 text-[11px] text-muted-foreground"
        >
          <FiMoreHorizontal className="h-6 w-6 border p-1 rounded-full" />
          <span className="leading-none">More</span>
        </button>
      </SheetTrigger>

      <SheetContent
        side="left"
        className="p-0 w-[86vw] sm:w-[420px] flex flex-col gap-0"
      >
        <div className="p-4 border-b shrink-0">
          <div className="font-semibold">More</div>
          <div className="text-xs text-muted-foreground">All sections</div>
        </div>

        <SheetTitle className="sr-only">More Navigation</SheetTitle>

        <nav className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-2 space-y-1">
          <NavMenuList
            mode="sections"
            filteredMenu={filteredMenu}
            pathname={pathname}
            getItemBadge={getItemBadge}
            openSection={openSection}
            toggleSection={toggleSection}
            sectionRefs={sectionRefs}
            onNavigate={() => setMoreOpen(false)}
          />
        </nav>

        {/* The phone's way into settings, now the top nav has no cog. */}
        <div className="shrink-0 border-t p-2">
          {agentLink && (
            <SidebarAgentLink
              name={agentLink.name}
              active={agentLink.active}
              onNavigate={() => setMoreOpen(false)}
            />
          )}
          <SidebarSettingsLink
            active={inSettings}
            onNavigate={() => setMoreOpen(false)}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}

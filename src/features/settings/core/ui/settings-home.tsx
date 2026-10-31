"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import PageHeader from "@/shared/ui/page-header";
import { NavMenuList } from "@/features/admin-nav/ui/nav-menu-list";
import {
  firstSettingsLink,
  useSettingsMenu,
} from "@/features/admin-nav/hooks/use-settings-menu";

/** Tailwind's md breakpoint, where the fixed sidebar appears. */
const DESKTOP_QUERY = "(min-width: 768px)";

/**
 * /settings itself.
 *
 * On a computer the settings sidebar already lists every page, so this
 * opens the first one the person can use, the way Shopify opens General.
 * A phone has no sidebar, so there this page is the list.
 */
export default function SettingsHome() {
  const router = useRouter();
  const pathname = usePathname();
  const { items, ready } = useSettingsMenu();
  const sectionRefs = useRef(new Map<string, HTMLDivElement | null>());
  // Groups open in place, one at a time, like the sidebar's.
  const [openSection, setOpenSection] = useState<string | null>(null);
  const toggleSection = (title: string) =>
    setOpenSection((open) => (open === title ? null : title));

  const first = firstSettingsLink(items);

  useEffect(() => {
    if (!ready || !first) return;
    if (window.matchMedia(DESKTOP_QUERY).matches) router.replace(first);
  }, [ready, first, router]);

  if (ready && items.length === 0) {
    return (
      <PageHeader
        title="Settings"
        description="Your role doesn't include any settings. Ask the account owner if you need to change one."
      />
    );
  }

  return (
    <div className="md:hidden">
      <PageHeader title="Settings" />
      <nav className="flex flex-col gap-0.5">
        <NavMenuList
          filteredMenu={items}
          pathname={pathname}
          getItemBadge={() => null}
          openSection={openSection}
          toggleSection={toggleSection}
          sectionRefs={sectionRefs}
        />
      </nav>
    </div>
  );
}

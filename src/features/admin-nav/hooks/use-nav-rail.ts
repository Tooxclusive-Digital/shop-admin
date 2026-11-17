"use client";

import { usePathname } from "next/navigation";
import { isRailPath } from "../config/nav-rail";
import { isSettingsPath } from "../config/admin-nav.config";
import { useRailExpanded } from "./rail-expanded";

/**
 * Whether the sidebar is the narrow icon rail right now: on a page that
 * asks for the room (the AI Assistant, Point of Sale), unless its full
 * menu was opened for this visit. The content area and the top bar follow
 * the sidebar's width with this. Settings always shows the full list.
 */
export function useNavRail() {
  const pathname = usePathname();
  const expanded = useRailExpanded(pathname);
  return isRailPath(pathname) && !isSettingsPath(pathname) && !expanded;
}

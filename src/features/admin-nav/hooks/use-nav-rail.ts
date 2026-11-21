"use client";

import { usePathname } from "next/navigation";
import { isRailPath } from "../config/nav-rail";
import { isSettingsPath } from "../config/admin-nav.config";
import { useRailExpanded } from "./rail-expanded";
import { useAssistantPanel } from "@/features/assistant/panel/assistant-panel-provider";

/**
 * Whether the sidebar is the narrow icon rail right now: on a page that
 * asks for the room (the AI Assistant, Point of Sale), or while the AI
 * Assistant's panel is open beside a page (Tyler, 2026-11-21: the panel
 * pushes the page, and the sidebar gives up its room), unless its full
 * menu was opened for this visit. The content area and the top bar follow
 * the sidebar's width with this. Settings always shows the full list.
 */
export function useNavRail() {
  const pathname = usePathname();
  const expanded = useRailExpanded(pathname);
  const panelOpen = useAssistantPanel()?.open ?? false;
  return (
    (isRailPath(pathname) || panelOpen) &&
    !isSettingsPath(pathname) &&
    !expanded
  );
}

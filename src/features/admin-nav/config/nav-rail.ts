import { AGENT_PATH } from "@/features/agent/agent-paths";

/** Sidebar width in each mode — shared between AdminSidebar (which
 * renders at this width) and the layout's own content margin (which
 * must match it exactly, or the content area either overlaps the
 * sidebar or leaves a dead gap where it used to be). */
export const SIDEBAR_WIDTH_PX = 232;
export const SIDEBAR_WIDTH_ICON_ONLY_PX = 72;

/**
 * Pages that narrow the sidebar to the icon rail while they're open: the
 * AI Assistant (room for its chats), Point of Sale (room for the till)
 * and Temi (room for its own menu). The rail keeps every row the person
 * can open, and the full sidebar returns on leaving the page. They all
 * work the same way (Tyler, 2026-11-17); this replaced sales view, a
 * remembered mode that cut the menu to seven counter rows on every page.
 */
const RAIL_PATHS = ["/assistant", "/sales/transaction", AGENT_PATH, "/chats"];

export function isRailPath(pathname: string | null | undefined) {
  if (!pathname) return false;
  return RAIL_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

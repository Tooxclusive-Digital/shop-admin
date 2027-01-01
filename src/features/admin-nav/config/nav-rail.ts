/** Sidebar width in each mode — shared between AdminSidebar (which
 * renders at this width) and the layout's own content margin (which
 * must match it exactly, or the content area either overlaps the
 * sidebar or leaves a dead gap where it used to be). */
export const SIDEBAR_WIDTH_PX = 208;
export const SIDEBAR_WIDTH_ICON_ONLY_PX = 56;

/**
 * Pages that narrow the sidebar to the icon rail while they're open: the
 * AI Assistant (room for its chats), Point of Sale (room for the till),
 * Chats and Automations (room for its board; Tyler, 2027-01-01). The rail keeps every row the person can open, and the full
 * sidebar returns on leaving the page. They all work the same way (Tyler,
 * 2026-11-17); this replaced sales view, a remembered mode that cut the
 * menu to seven counter rows on every page. Temi was one until it became
 * a settings page (2026-12-06), where the settings list stays in full.
 */
const RAIL_PATHS = [
  "/assistant",
  "/sales/transaction",
  "/chats",
  "/automations",
];

export function isRailPath(pathname: string | null | undefined) {
  if (!pathname) return false;
  return RAIL_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

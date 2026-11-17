/**
 * Whether this browser is in sales view.
 *
 * Per browser, not per user: a counter PC is usually shared, and the
 * view belongs to the machine. Someone who switches to sales view at
 * the counter should not find their office laptop stripped down too.
 *
 * Lives in its own module so the top nav can import the key without
 * pulling in the nav hook (and with it every badge-count query).
 */
export const SALES_VIEW_KEY = "admin-nav:sales-view";

/** Sidebar width in each mode — shared between AdminSidebar (which
 * renders at this width) and the layout's own content margin (which
 * must match it exactly, or the content area either overlaps the
 * sidebar or leaves a dead gap where it used to be). */
export const SIDEBAR_WIDTH_PX = 232;
export const SIDEBAR_WIDTH_ICON_ONLY_PX = 72;

/**
 * Pages that narrow the sidebar to the icon rail while they're open,
 * whatever sales view is set to: the AI Assistant needs the width for its
 * chats column. Unlike sales view, the rail here keeps every row the
 * person can open, and the full sidebar returns on leaving the page.
 */
const RAIL_PATHS = ["/assistant"];

export function isRailPath(pathname: string | null | undefined) {
  if (!pathname) return false;
  return RAIL_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

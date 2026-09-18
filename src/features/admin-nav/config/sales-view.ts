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

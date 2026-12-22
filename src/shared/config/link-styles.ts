/**
 * Links in lists are dark, not blue: a column of blue names reads as a
 * column of buttons. Blue is for actions ("Add item", "View all").
 */

/** The row's own record: an order number, a post's title. */
export const ROW_LINK = "font-semibold text-foreground hover:underline";

/** A different record named in the row: its customer, its order. The dots
 * say it goes somewhere else than the row does. */
export const RELATED_LINK =
  "text-foreground underline decoration-dotted decoration-muted-foreground/50 underline-offset-[3px] hover:decoration-foreground";

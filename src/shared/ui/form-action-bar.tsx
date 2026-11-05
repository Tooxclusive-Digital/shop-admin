"use client";

import { cn } from "@/lib/utils";

/**
 * A save/cancel bar pinned to the bottom of the viewport.
 *
 * On a long form the actions are otherwise at the end of a scroll: a
 * merchant who changes the first field has to travel to the bottom to
 * commit it. Pinned, the action is always one click away, and the bar
 * doubles as a signal that the page is a form with unsaved work in it.
 *
 * Positioned against the admin shell rather than the window: it starts
 * where the sidebar ends, from the same --admin-main-ml the main area and
 * top bar use (232px with the full nav, the narrow rail in sales view).
 * A fixed 255px left a gap beside the rail, and was never the sidebar's
 * real width.
 * It sits below the mobile tab bar (z-50) and above the page, and clears
 * the Zuri FAB by leaving the right edge padded on mobile, where the FAB
 * sits at bottom-20.
 */
export function FormActionBar({
  children,
  className,
  contentClassName,
  spacerClassName,
}: {
  children: React.ReactNode;
  /** The fixed bar itself — positioning and background. */
  className?: string;
  /** The spacer that reserves the bar's height, for a page that sizes
   *  itself to end above the bar and so doesn't need it. */
  spacerClassName?: string;
  /** The row the buttons sit in, for layouts that need more than a
   *  left-aligned group (a wizard putting Back opposite Continue). */
  contentClassName?: string;
}) {
  return (
    <>
      {/* Reserves the bar's own height in the flow. The layout's bottom
          padding was sized for the floating FAB, which leaves about 14px
          under a fixed bar on mobile — close enough that the last field
          reads as touching it. A spacer keeps that independent of the
          shell's padding, so neither has to know about the other. */}
      <div aria-hidden className={cn("h-20 md:h-16", spacerClassName)} />

      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur",
          "md:left-[var(--admin-main-ml,232px)] transition-[left] duration-150",
          // Mobile: clear the tab bar beneath it. Desktop: normal padding.
          "pb-20 md:pb-0",
          className,
        )}
      >
        {/* Right padding clears the Zuri FAB, which floats bottom-right
            at every breakpoint. */}
        <div
          className={cn(
            "flex items-center gap-3 py-3 pl-3 pr-24 sm:pl-5",
            contentClassName,
          )}
        >
          {children}
        </div>
      </div>
    </>
  );
}

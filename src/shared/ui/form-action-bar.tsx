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
 * Positioned against the admin shell rather than the window — the sidebar
 * is 255px wide and fixed, so a bar at `left-0` would run underneath it.
 * It sits below the mobile tab bar (z-50) and above the page, and clears
 * the Zuri FAB by leaving the right edge padded on mobile, where the FAB
 * sits at bottom-20.
 */
export function FormActionBar({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur",
        "md:left-[255px]",
        // Mobile: clear the tab bar beneath it. Desktop: normal padding.
        "pb-20 md:pb-0",
        className,
      )}
    >
      {/* Right padding clears the Zuri FAB, which floats bottom-right at
          every breakpoint. */}
      <div className="flex items-center gap-3 py-3 pl-3 pr-24 sm:pl-5">
        {children}
      </div>
    </div>
  );
}

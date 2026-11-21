"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { PiMagnifyingGlass } from "react-icons/pi";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { GlobalSearch } from "./global-search";

// The platform never changes while the page is open.
const noopSubscribe = () => () => {};

/**
 * Search, at the top of the sidebar (Tyler, 2026-11-21: out of the top
 * bar, which was crowded). A row with ⌘K, an icon on the rail; it and ⌘K
 * open the search window: customers, orders, invoices and quotes, with
 * the pages opened lately when nothing is typed.
 */
export function SidebarSearch({ iconOnly }: { iconOnly: boolean }) {
  const [open, setOpen] = useState(false);
  const shortcut = useSyncExternalStore(
    noopSubscribe,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"),
    () => null,
  );

  // ⌘K / Ctrl+K from anywhere in the admin.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((was) => !was);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const trigger = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Search"
      className={cn(
        // A filled box, like the search it replaced in the top bar, so it
        // reads as search rather than one more menu row.
        "flex w-full items-center gap-2.5 rounded-lg bg-muted text-left text-sm text-muted-foreground transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        iconOnly ? "h-10 justify-center" : "h-9 px-3",
      )}
    >
      <PiMagnifyingGlass
        className={cn("shrink-0", iconOnly ? "size-5" : "size-4")}
      />
      {!iconOnly && (
        <>
          <span className="flex-1 truncate">Search</span>
          {shortcut && (
            <kbd className="pointer-events-none rounded border bg-popover px-1.5 py-0.5 font-sans text-[11px] font-medium text-muted-foreground">
              {shortcut}
            </kbd>
          )}
        </>
      )}
    </button>
  );

  return (
    <>
      {/* Its own gap above the menu (the menu's top padding was all
          there was between them). */}
      <div className={cn("shrink-0 pt-1 pb-3", iconOnly ? "px-2" : "px-3")}>
        {iconOnly ? (
          <Tooltip>
            <TooltipTrigger asChild>{trigger}</TooltipTrigger>
            <TooltipContent side="right">Search ({shortcut})</TooltipContent>
          </Tooltip>
        ) : (
          trigger
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="top-[12vh] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl"
        >
          <DialogTitle className="sr-only">Search</DialogTitle>
          {open && <GlobalSearch onDone={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

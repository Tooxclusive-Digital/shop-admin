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
        "flex w-full items-center gap-3 rounded-lg py-2 text-left text-[13.5px] font-medium text-sidebar-foreground/75 transition-colors hover:bg-foreground/[0.05] hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        iconOnly ? "justify-center px-2" : "px-3",
      )}
    >
      <PiMagnifyingGlass
        className={cn(
          "shrink-0 text-muted-foreground",
          iconOnly ? "size-[22px]" : "size-5",
        )}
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
      <div className={cn("shrink-0", iconOnly ? "px-2" : "px-3")}>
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

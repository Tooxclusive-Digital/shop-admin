"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/dialog";
import { GlobalSearch } from "./global-search";

// The platform never changes while the page is open.
const noopSubscribe = () => () => {};

/**
 * Search in the top bar: a box that opens the search window (customers,
 * orders, invoices and quotes, with Recent and the quick filters before
 * anything is typed). Clicking it or ⌘K opens it (Tyler, 2026-11-21: the
 * box stays in the top bar, the window from the sidebar trial stays too).
 */
export function TopBarSearch() {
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

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search"
        aria-haspopup="dialog"
        className="flex w-[clamp(16rem,31vw,28rem)] items-center gap-2 rounded-lg bg-muted px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-foreground/[0.07] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/20"
      >
        <Search size={14} className="shrink-0" />
        <span className="flex-1 truncate">
          Search customers, orders, invoices, quotes...
        </span>
        {shortcut && (
          <kbd className="pointer-events-none shrink-0 rounded border bg-popover px-1.5 py-0.5 font-sans text-[12px] font-medium text-muted-foreground">
            {shortcut}
          </kbd>
        )}
      </button>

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

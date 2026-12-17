"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";

/** A page this person opened lately, for Recent in search. */
export type RecentPage = {
  href: string;
  /** The page's own heading (an order number, a customer's name). */
  title: string;
  /** Where it lives: Orders, Customers, Products… */
  section: string;
  at: number;
};

const MAX = 8;
// Stable, or the store re-renders forever on an empty list.
const NONE: RecentPage[] = [];
// A page's heading can wait on its data: look a few times before falling
// back to the section's name.
const LOOK_EVERY_MS = 700;
const LOOKS = 5;

const SECTIONS: [RegExp, string][] = [
  [/^\/dashboard/, "Home"],
  [/^\/sales\/orders/, "Orders"],
  [/^\/sales\/rfqs/, "Quotes"],
  [/^\/sales\/invoices/, "Invoices"],
  [/^\/sales\/pipeline|^\/sales\/follow-ups|^\/sales\/activities/, "Sales CRM"],
  [/^\/sales\/payment-links/, "Payment links"],
  [/^\/sales\/abandoned-carts/, "Abandoned carts"],
  [/^\/sales\/payments-received/, "Payments"],
  [/^\/sales\/(payouts|expenses)|^\/wallet/, "Finance"],
  [/^\/customers/, "Customers"],
  [/^\/reviews/, "Reviews"],
  [/^\/products|^\/collections|^\/barcodes/, "Products"],
  [/^\/bookings/, "Bookings"],
  [/^\/inventory/, "Inventory"],
  [/^\/analytics/, "Analytics"],
  [/^\/reports/, "Reports"],
  [/^\/marketing\/discounts/, "Discounts"],
  [/^\/marketing\/campaigns/, "Campaigns"],
  [/^\/loyalty/, "Loyalty"],
  [/^\/marketing/, "Marketing"],
  [/^\/content/, "Content"],
  [/^\/online-store/, "Online store"],
  [/^\/settings|^\/billing|^\/plugins/, "Settings"],
  [/^\/chats/, "Chats"],
  [/^\/assistant/, "AI Assistant"],
];

// Pages that aren't places to go back to.
const SKIP = [/^\/$/, /^\/onboarding/, /^\/sales\/transaction/, /\/new$/];

function sectionFor(pathname: string) {
  return SECTIONS.find(([pattern]) => pattern.test(pathname))?.[1] ?? null;
}

const keyFor = (storeId: string) => `recent-pages:${storeId}`;

/** The store's recently opened pages on this device, newest first. */
export function useRecentPages() {
  const { activeStoreId } = useStoreScope();
  // Before the store is known, an empty list nothing is saved to.
  return usePersistedState<RecentPage[]>(
    activeStoreId ? keyFor(activeStoreId) : "recent-pages:pending",
    NONE,
  );
}

/**
 * Remembers each page the person opens in this store, by its heading once
 * it has rendered. Kept on the device, eight at most, newest first.
 */
export function useRecordRecentPages() {
  const pathname = usePathname();
  const { activeStoreId } = useStoreScope();
  const [recent, setRecent] = useRecentPages();

  useEffect(() => {
    // On a fresh load the store arrives a moment after the page: wait for
    // it, or the first page is filed under no store.
    if (!activeStoreId) return;
    if (!pathname || SKIP.some((p) => p.test(pathname))) return;
    const section = sectionFor(pathname);
    if (!section) return;
    let looks = 0;
    let timer: ReturnType<typeof setTimeout>;
    const record = () => {
      looks += 1;
      const heading = document
        .querySelector("main h1")
        ?.textContent?.trim()
        .slice(0, 80);
      if (!heading && looks < LOOKS) {
        timer = setTimeout(record, LOOK_EVERY_MS);
        return;
      }
      setRecent(
        [
          {
            href: pathname,
            title: heading || section,
            section,
            at: Date.now(),
          },
          ...recent.filter((p) => p.href !== pathname),
        ].slice(0, MAX),
      );
    };
    timer = setTimeout(record, LOOK_EVERY_MS);
    return () => clearTimeout(timer);
    // Once per page and store: the list itself changing doesn't record
    // again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, activeStoreId]);
}

/** Renders nothing: records the pages opened, for Recent in search. */
export function RecentPagesRecorder() {
  useRecordRecentPages();
  return null;
}

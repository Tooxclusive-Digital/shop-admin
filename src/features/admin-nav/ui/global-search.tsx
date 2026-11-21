// features/admin-nav/ui/global-search.tsx
"use client";

import { useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X, Loader2, ChevronRight, History } from "lucide-react";
import { useGlobalSearch, type SearchScope } from "../hooks/use-global-search";
import { useRecentPages } from "../hooks/use-recent-pages";
import { QUICK_FILTERS } from "../config/quick-filters";
import { Badge } from "@/shared/ui/badge";
import { getSearchStatusVariant } from "@/shared/lib/status-variants";

const SECTION_META = {
  orders: {
    label: "Orders",
    href: (id: string) => `/sales/orders/${id}`,
    listHref: "/sales/orders",
  },
  invoices: {
    label: "Invoices",
    href: (id: string) => `/sales/invoices/${id}`,
    listHref: "/sales/invoices",
  },
  quotes: {
    label: "Quotes",
    href: (id: string) => `/sales/rfqs/${id}`,
    listHref: "/sales/rfqs",
  },
  customers: {
    label: "Customers",
    href: (id: string) => `/customers/${id}`,
    listHref: "/customers",
  },
} as const;

type Section = keyof typeof SECTION_META;

const SEARCH_SCOPES: { value: SearchScope; label: string }[] = [
  { value: "all", label: "All" },
  { value: "customers", label: "Customers" },
  { value: "orders", label: "Orders" },
  { value: "invoices", label: "Invoices" },
  { value: "quotes", label: "Quotes" },
];

const SECTIONS: Section[] = ["orders", "invoices", "quotes", "customers"];

const RECENT_SHOWN = 5;

const sectionLabel =
  "px-4 pb-1 pt-3 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground";
const row =
  "group flex w-full items-center justify-between gap-3 px-4 py-2 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none";

/**
 * The search window (⌘K, or the search box in the top bar): customers, orders,
 * invoices and quotes. With nothing typed it offers the pages opened
 * lately and the quick filters. `onDone` closes the window after a jump.
 */
export function GlobalSearch({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const [recentPages] = useRecentPages();

  const {
    query,
    setQuery,
    scope,
    setScope,
    results,
    isLoading,
    clear,
    totalResults,
    isAnswered,
  } = useGlobalSearch();

  const go = (href: string) => {
    router.push(href);
    clear();
    onDone();
  };

  const typed = !!query.trim();
  const showResults = typed && totalResults > 0;
  const showNoResults = typed && isAnswered && !isLoading && totalResults === 0;
  // The page you're on isn't somewhere to go back to.
  const recent = recentPages
    .filter((p) => p.href !== pathname)
    .slice(0, RECENT_SHOWN);

  const activeSections = scope === "all" ? SECTIONS : ([scope] as Section[]);

  const placeholder =
    scope === "all"
      ? "Search customers, orders, invoices, quotes..."
      : `Search ${SEARCH_SCOPES.find((s) => s.value === scope)?.label.toLowerCase()}...`;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || !typed) return;
    if (scope !== "all") {
      const meta = SECTION_META[scope as Section];
      go(`${meta.listHref}?search=${encodeURIComponent(query.trim())}`);
      return;
    }
    const topSection = SECTIONS.reduce(
      (best, section) =>
        results[section].length >= results[best].length ? section : best,
      "orders" as Section,
    );
    go(
      `${SECTION_META[topSection].listHref}?search=${encodeURIComponent(query.trim())}`,
    );
  };

  return (
    <div className="flex max-h-[70vh] flex-col bg-popover">
      {/* Input */}
      <div className="flex shrink-0 items-center gap-2.5 border-b px-4 py-3">
        {isLoading ? (
          <Loader2
            size={16}
            className="shrink-0 animate-spin text-muted-foreground"
          />
        ) : (
          <Search size={16} className="shrink-0 text-muted-foreground" />
        )}
        <input
          ref={inputRef}
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Search"
          className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
        />
        {/* Clear empties the box; ✕ closes the window (one ✕ only, so
            the two can't be confused). */}
        {query && (
          <button
            onClick={() => {
              clear();
              inputRef.current?.focus();
            }}
            type="button"
            className="shrink-0 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        )}
        <button
          onClick={onDone}
          type="button"
          aria-label="Close search"
          className="-mr-1.5 flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X size={16} />
        </button>
      </div>

      {/* Scope filters */}
      <div className="flex shrink-0 flex-wrap gap-1.5 border-b px-4 py-2">
        {SEARCH_SCOPES.map((item) => {
          const active = scope === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => {
                setScope(item.value);
                inputRef.current?.focus();
              }}
              className={[
                "rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-muted-foreground hover:text-foreground",
              ].join(" ")}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        {!typed && (
          <>
            {recent.length > 0 && (
              <>
                <p className={sectionLabel}>Recent</p>
                {recent.map((page) => (
                  <button
                    key={page.href}
                    type="button"
                    onClick={() => go(page.href)}
                    className={row}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <History className="size-4 shrink-0 text-muted-foreground" />
                      <span className="truncate text-sm font-medium text-foreground">
                        {page.title}
                      </span>
                    </span>
                    {page.title !== page.section && (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {page.section}
                      </span>
                    )}
                  </button>
                ))}
              </>
            )}

            <p className={sectionLabel}>Quick filters</p>
            {QUICK_FILTERS.map((filter) => (
              <button
                key={filter.href}
                type="button"
                onClick={() => go(filter.href)}
                className={row}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md border text-muted-foreground">
                    <filter.icon className="size-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {filter.label}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {filter.description}
                    </span>
                  </span>
                </span>
                <ChevronRight
                  size={14}
                  className="shrink-0 text-muted-foreground"
                />
              </button>
            ))}
          </>
        )}

        {/* Results */}
        {showResults &&
          activeSections.map((section) => {
            const rows = results[section];
            if (!rows.length) return null;
            const meta = SECTION_META[section];
            return (
              <div key={section}>
                <div className="flex items-center justify-between pr-4">
                  <p className={sectionLabel}>{meta.label}</p>
                  <button
                    type="button"
                    onClick={() =>
                      go(
                        `${meta.listHref}?search=${encodeURIComponent(query.trim())}`,
                      )
                    }
                    className="flex items-center gap-0.5 pt-2 text-[12px] text-primary hover:underline"
                  >
                    See all
                    <ChevronRight size={11} />
                  </button>
                </div>
                {rows.map((result) => {
                  const title =
                    section === "customers"
                      ? result.customer || result.email || "Unnamed customer"
                      : result.number || "Untitled";
                  const subtitle =
                    section === "customers"
                      ? result.email || null
                      : result.customer || null;
                  return (
                    <button
                      key={result.id}
                      type="button"
                      onClick={() => go(meta.href(result.id))}
                      className={row}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {title}
                        </span>
                        {subtitle && (
                          <span className="block truncate text-xs text-muted-foreground">
                            {subtitle}
                          </span>
                        )}
                      </span>
                      {result.status ? (
                        <Badge
                          variant={getSearchStatusVariant(result.status)}
                          className="shrink-0 capitalize"
                        >
                          {result.status.replace(/_/g, " ")}
                        </Badge>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            );
          })}

        {/* No results */}
        {showNoResults && (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-muted-foreground">
              No results for{" "}
              <span className="font-medium">&quot;{query}&quot;</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try a customer name, email, order number, invoice number or quote
              number
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

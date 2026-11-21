// features/admin-nav/ui/global-search.tsx
"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X, Loader2, ChevronRight, History } from "lucide-react";
import { useGlobalSearch, type SearchScope } from "../hooks/use-global-search";
import { useRecentPages } from "../hooks/use-recent-pages";
import { useOnClickOutside } from "@/shared/hooks/use-on-click-outside";
import { cn } from "@/lib/utils";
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

// The platform never changes while the page is open.
const noopSubscribe = () => () => {};

export function GlobalSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const [recentPages] = useRecentPages();
  const containerRef = useRef<HTMLDivElement>(
    null,
  ) as React.RefObject<HTMLDivElement>;
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    query,
    setQuery,
    scope,
    setScope,
    results,
    isLoading,
    isOpen,
    setIsOpen,
    clear,
    totalResults,
  } = useGlobalSearch();

  useOnClickOutside(containerRef, () => setIsOpen(false));

  // ⌘K / Ctrl+K from anywhere in the admin focuses the search. The hint
  // in the field shows the key for this platform; the server can't know
  // it, so it renders nothing there and fills in on the client.
  const shortcut = useSyncExternalStore(
    noopSubscribe,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"),
    () => null,
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setIsOpen]);

  const showQuickFilters = isOpen && !query.trim();
  // Pages opened lately in this store; the one you're on isn't somewhere
  // to go back to.
  const recent = recentPages
    .filter((p) => p.href !== pathname)
    .slice(0, RECENT_SHOWN);
  const showResults = isOpen && !!query.trim() && totalResults > 0;
  const showNoResults =
    isOpen && !!query.trim() && !isLoading && totalResults === 0;

  const activeSections = scope === "all" ? SECTIONS : ([scope] as Section[]);

  // Short until it's open: the closed box only says what it is.
  const placeholder = !isOpen
    ? "Search"
    : scope === "all"
      ? "Search customers, orders, invoices, quotes..."
      : `Search ${SEARCH_SCOPES.find((s) => s.value === scope)?.label.toLowerCase()}...`;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      inputRef.current?.blur();
      return;
    }

    if (e.key === "Enter" && query.trim()) {
      if (scope !== "all") {
        const meta = SECTION_META[scope as Section];
        router.push(
          `${meta.listHref}?search=${encodeURIComponent(query.trim())}`,
        );
        clear();
        return;
      }

      const topSection = SECTIONS.reduce(
        (best, section) =>
          results[section].length >= results[best].length ? section : best,
        "orders" as Section,
      );

      router.push(
        `${SECTION_META[topSection].listHref}?search=${encodeURIComponent(query.trim())}`,
      );
      clear();
    }
  };

  return (
    // A small box in the top bar until it's used (Tyler, 2026-11-21: the
    // bar was crowded); clicking it or ⌘K widens it for the results.
    <div
      ref={containerRef}
      className={cn(
        "relative transition-[width] duration-200",
        isOpen ? "w-[clamp(18rem,36vw,35rem)]" : "w-56",
      )}
    >
      {/* Input */}
      <div className="flex items-center gap-2 bg-muted rounded-lg px-3 py-2 focus-within:ring-[3px] focus-within:ring-ring/20 transition-all">
        {isLoading ? (
          <Loader2
            size={14}
            className="text-muted-foreground animate-spin shrink-0"
          />
        ) : (
          <Search size={14} className="text-muted-foreground shrink-0" />
        )}

        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />

        {query ? (
          <button onClick={clear} type="button" aria-label="Clear search">
            <X
              size={13}
              className="text-muted-foreground hover:text-muted-foreground"
            />
          </button>
        ) : shortcut ? (
          <kbd className="pointer-events-none shrink-0 rounded border bg-popover px-1.5 py-0.5 font-sans text-[12px] font-medium text-muted-foreground">
            {shortcut}
          </kbd>
        ) : null}
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full mt-1.5 left-0 right-0 bg-popover rounded-lg border shadow-lg z-50 overflow-hidden">
          {/* Scope filters */}
          <div className="px-3 py-2 border-b bg-popover">
            <div className="flex flex-wrap gap-1.5">
              {SEARCH_SCOPES.map((item) => {
                const active = scope === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setScope(item.value);
                      setIsOpen(true);
                      inputRef.current?.focus();
                    }}
                    className={[
                      "px-2.5 py-1 rounded-full text-[12px] font-medium transition-colors",
                      active
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground hover:bg-muted",
                    ].join(" ")}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent pages */}
          {showQuickFilters && recent.length > 0 && (
            <>
              <div className="px-3 py-2 border-b">
                <span className="text-[12px] font-semibold text-muted-foreground uppercase tracking-wide">
                  Recent
                </span>
              </div>

              {recent.map((page) => (
                <button
                  key={page.href}
                  onClick={() => {
                    router.push(page.href);
                    clear();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 hover:bg-muted transition-colors text-left"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <History className="size-4 shrink-0 text-muted-foreground" />
                    <span className="text-sm font-medium text-foreground truncate">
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

          {/* Quick filters */}
          {showQuickFilters && (
            <>
              <div className="px-3 py-2 border-b">
                <span className="text-[12px] font-semibold text-muted-foreground uppercase tracking-wide">
                  Quick Filters
                </span>
              </div>

              {QUICK_FILTERS.map((filter) => (
                <button
                  key={filter.href}
                  onClick={() => {
                    router.push(filter.href);
                    clear();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-muted transition-colors text-left group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-md border text-muted-foreground">
                      <filter.icon className="size-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {filter.label}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {filter.description}
                      </p>
                    </div>
                  </div>

                  <ChevronRight
                    size={14}
                    className="text-muted-foreground group-hover:text-muted-foreground shrink-0 ml-2 transition-colors"
                  />
                </button>
              ))}
            </>
          )}

          {/* Results */}
          {showResults && (
            <>
              {activeSections.map((section) => {
                const rows = results[section];
                if (!rows.length) return null;

                const meta = SECTION_META[section];

                return (
                  <div key={section}>
                    <div className="flex items-center justify-between px-3 py-1.5 bg-muted border-b">
                      <span className="text-[12px] font-semibold text-muted-foreground uppercase tracking-wide">
                        {meta.label}
                      </span>

                      <button
                        onClick={() => {
                          router.push(
                            `${meta.listHref}?search=${encodeURIComponent(query.trim())}`,
                          );
                          clear();
                        }}
                        className="flex items-center gap-0.5 text-[12px] text-primary hover:underline"
                      >
                        See all
                        <ChevronRight size={11} />
                      </button>
                    </div>

                    {rows.map((row) => {
                      const title =
                        section === "customers"
                          ? row.customer || row.email || "Unnamed customer"
                          : row.number || "Untitled";

                      const subtitle =
                        section === "customers"
                          ? row.email || null
                          : row.customer || null;

                      return (
                        <button
                          key={row.id}
                          onClick={() => {
                            router.push(meta.href(row.id));
                            clear();
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 hover:bg-muted transition-colors text-left"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">
                              {title}
                            </p>

                            {subtitle && (
                              <p className="text-xs text-muted-foreground truncate">
                                {subtitle}
                              </p>
                            )}
                          </div>

                          {row.status ? (
                            <Badge
                              variant={getSearchStatusVariant(row.status)}
                              className="ml-2 shrink-0 capitalize"
                            >
                              {row.status.replace(/_/g, " ")}
                            </Badge>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </>
          )}

          {/* No results */}
          {showNoResults && (
            <div className="px-3 py-6 text-center">
              <p className="text-sm text-muted-foreground">
                No results for{" "}
                <span className="font-medium">&quot;{query}&quot;</span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Try a customer name, email, order number, invoice number or
                quote number
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

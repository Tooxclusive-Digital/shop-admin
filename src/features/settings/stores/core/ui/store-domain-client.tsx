/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Badge } from "@/shared/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription } from "@/shared/ui/card";
import { Search, Star, Plus, Loader2, CheckCircle2, XCircle } from "lucide-react";

import { useStores } from "../hooks/use-stores";
import type { Store } from "../types/store.type";
import { useStoreDomains } from "../hooks/use-store-domains";
import { StoreDomainsModal } from "./store-domains-modal";

function normalizeDomain(input: string) {
  let s = (input || "").trim().toLowerCase();
  s = s.replace(/^https?:\/\//, "");
  s = s.split("/")[0].split("?")[0].split("#")[0];
  s = s.split(":")[0];
  if (s.endsWith(".")) s = s.slice(0, -1);
  if (s.startsWith("www.")) s = s.slice(4);
  return s;
}

export default function StoreDomainsClient({ storeId }: { storeId: string }) {
  const { stores } = useStores();
  const store = useMemo<Store | null>(
    () => stores.find((s) => s.id === storeId) ?? null,
    [stores, storeId],
  );

  const { domains, isLoading, fetchError } = useStoreDomains(storeId);

  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchState, setSearchState] = useState<
    | { status: "idle" }
    | { status: "loading" }
    | { status: "result"; domain: string; available: boolean | null; error?: string }
  >({ status: "idle" });

  const runSearch = async () => {
    const query = searchQuery.trim();
    if (!query) return;

    setSearchState({ status: "loading" });
    try {
      const res = await fetch(
        `/api/domains/check?domain=${encodeURIComponent(query)}`,
      );
      const data = await res.json();

      if (!res.ok) {
        setSearchState({
          status: "result",
          domain: query,
          available: null,
          error: data?.error ?? "Could not check this domain right now.",
        });
        return;
      }

      setSearchState({
        status: "result",
        domain: data.domain ?? query,
        available: data.available,
        error: data.error,
      });
    } catch {
      setSearchState({
        status: "result",
        domain: query,
        available: null,
        error: "Could not check this domain right now.",
      });
    }
  };

  const activeDomains = useMemo(
    () => (domains ?? []).filter((d: any) => !d?.deletedAt),
    [domains],
  );

  const primaryDomain = useMemo(() => {
    const primary = activeDomains.find((d: any) => d.isPrimary)?.domain;
    if (primary) return normalizeDomain(primary);
    const first = activeDomains[0]?.domain;
    return first ? normalizeDomain(first) : "";
  }, [activeDomains]);

  const hasDomains = Boolean(primaryDomain);

  if (isLoading) {
    return <div className="h-40 max-w-2xl animate-pulse rounded-xl bg-muted" />;
  }

  if (fetchError) {
    return (
      <p className="text-sm text-destructive">
        Failed to load domains: {fetchError}
      </p>
    );
  }

  return (
    <div className="max-w-2xl space-y-4">
      {/* Domains — one card, compact rows, no repeated header chrome per row */}
      <Card className="py-0 gap-0 overflow-hidden">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold">Domain</h2>
            <p className="text-xs text-muted-foreground">
              The address that points to {store?.name ?? "this store"}.
            </p>
          </div>
          <Button size="sm" onClick={() => setOpen(true)} disabled={!storeId}>
            {hasDomains ? (
              "Edit"
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Set up
              </>
            )}
          </Button>
        </div>

        {!hasDomains ? (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">
            No domain yet. Set one up to give this store its own web address.
          </div>
        ) : (
          <div className="flex items-center gap-3 px-5 py-3 text-sm">
            <Star className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate font-mono">{primaryDomain}</span>
            <Badge variant="success" className="ml-auto shrink-0">
              Live
            </Badge>
          </div>
        )}
      </Card>

      {/* Find a new domain — availability check only, no purchase yet.
          Kept visually lighter than the domains card above since it's a
          lookup tool, not a peer section of connected domains. */}
      <div className="rounded-xl border border-dashed px-5 py-4">
        <CardHeader className="p-0">
          <CardTitle className="text-sm font-semibold">
            Find a new domain
          </CardTitle>
          <CardDescription className="text-xs">
            Check if a domain name is available. We don&apos;t sell domains
            yet — register it with any provider, then add it above.
          </CardDescription>
        </CardHeader>

        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
        >
          <Input
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (searchState.status === "result") {
                setSearchState({ status: "idle" });
              }
            }}
            placeholder="yourbrand.com"
            leftIcon={<Search className="h-4 w-4" />}
            className="h-9"
          />
          <Button
            type="submit"
            size="sm"
            className="shrink-0"
            disabled={!searchQuery.trim() || searchState.status === "loading"}
          >
            {searchState.status === "loading" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Search"
            )}
          </Button>
        </form>

        {searchState.status === "result" && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-sm">
            {searchState.available === true ? (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00c875]" />
                <span className="truncate font-mono">{searchState.domain}</span>
                <Badge variant="success" className="ml-auto shrink-0">
                  Available
                </Badge>
              </>
            ) : searchState.available === false ? (
              <>
                <XCircle className="h-4 w-4 shrink-0 text-destructive" />
                <span className="truncate font-mono">{searchState.domain}</span>
                <Badge variant="danger" className="ml-auto shrink-0">
                  Taken
                </Badge>
              </>
            ) : (
              <span className="text-xs text-muted-foreground">
                {searchState.error ?? "Could not check this domain."}
              </span>
            )}
          </div>
        )}
      </div>

      <StoreDomainsModal
        open={open}
        store={store}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

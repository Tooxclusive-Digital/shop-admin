/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Badge } from "@/shared/ui/badge";
import Loading from "@/shared/ui/loading";
import { SETTINGS_WIDTH, SettingsGroup } from "@/shared/ui/settings-group";
import { cn } from "@/lib/utils";
import { Search } from "lucide-react";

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

  if (isLoading) return <Loading />;

  if (fetchError) {
    return (
      <p className="text-sm text-destructive">
        Domains didn&apos;t load: {fetchError}
      </p>
    );
  }

  return (
    <div className={cn(SETTINGS_WIDTH, "mt-6 space-y-9 pb-6")}>
      <SettingsGroup
        title="Web address"
        description={`Where customers find ${store?.name ?? "this store"}.`}
      >
        <div className="col-span-full flex flex-wrap items-center justify-between gap-3">
          {hasDomains ? (
            <p className="flex min-w-0 items-center gap-2.5">
              <span className="truncate text-base font-medium">
                {primaryDomain}
              </span>
              <Badge variant="success">Live</Badge>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              No web address yet. Set one up to open this store to customers.
            </p>
          )}
          <Button
            variant={hasDomains ? "outline" : "default"}
            onClick={() => setOpen(true)}
            disabled={!storeId}
          >
            {hasDomains ? "Change" : "Set up"}
          </Button>
        </div>
      </SettingsGroup>

      {/* Checks whether a name is free, no purchase yet. */}
      <SettingsGroup
        title="Find a new domain"
        description="See if a name is free. We don't sell domains yet: register it with any provider, then add it above."
      >
        <div className="col-span-full space-y-3">
          <form
            className="flex gap-2"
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
              aria-label="Domain name to check"
              leftIcon={<Search className="size-4" />}
            />
            <Button
              type="submit"
              variant="outline"
              className="h-10 shrink-0"
              isLoading={searchState.status === "loading"}
              disabled={!searchQuery.trim() || searchState.status === "loading"}
            >
              Check
            </Button>
          </form>

          {searchState.status === "result" &&
            (searchState.available === null ? (
              <p className="text-sm text-muted-foreground">
                {searchState.error ?? "Could not check this domain."}
              </p>
            ) : (
              <p className="flex items-center gap-2.5 text-sm">
                <span className="truncate font-medium">
                  {searchState.domain}
                </span>
                <Badge variant={searchState.available ? "success" : "danger"}>
                  {searchState.available ? "Available" : "Taken"}
                </Badge>
              </p>
            ))}
        </div>
      </SettingsGroup>

      <StoreDomainsModal
        open={open}
        store={store}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

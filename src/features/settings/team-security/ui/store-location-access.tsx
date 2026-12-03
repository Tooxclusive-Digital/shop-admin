"use client";

import { useQueries } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { AppImage } from "@/shared/ui/app-image";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { cn } from "@/lib/utils";
import { fetchInventoryLocations } from "@/features/settings/inventory/locations/api/inventory-locations.api";
import type { InventoryLocation } from "@/features/settings/inventory/locations/types/inventory-location.type";

type Store = { id: string; name: string; imageUrl?: string | null };

type Props = {
  stores: Store[];
  storeIds: string[];
  onStoreIdsChange: (ids: string[]) => void;
  locationIds: string[];
  onLocationIdsChange: (ids: string[]) => void;
  homeLocationId: string | null;
  onHomeLocationIdChange: (id: string | null) => void;
  /** Their role has locations.all: no location choices to make. */
  allLocations: boolean;
  loading?: boolean;
  /** Show what's set without changing it (the account owner). */
  readOnly?: boolean;
};

/**
 * Store access with the locations inside each store. Ticking a store
 * ticks all of its locations, like the day-one backfill; untick the ones
 * the person doesn't work at, and pick their home. A warehouse in a store
 * with shops is for stock work only. A role with All locations works
 * everywhere, so it shows that instead.
 */
export function StoreLocationAccess({
  stores,
  storeIds,
  onStoreIdsChange,
  locationIds,
  onLocationIdsChange,
  homeLocationId,
  onHomeLocationIdChange,
  allLocations,
  loading = false,
  readOnly = false,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const results = useQueries({
    queries: stores.map((store) => ({
      queryKey: ["inventory-locations", store.id],
      enabled: !!session?.backendTokens?.accessToken,
      queryFn: () => fetchInventoryLocations(axios, { storeId: store.id }),
    })),
  });

  const locationsByStore = new Map<string, InventoryLocation[]>(
    stores.map((store, i) => [
      store.id,
      (results[i]?.data ?? []).filter((l) => l.isActive !== false),
    ]),
  );
  // Where a store has shops, people work at the shops: its warehouse is
  // for stock work (counts, transfers, dispatches), so it's assignable but
  // never anyone's home or "Working at" while they have a shop there.
  const storeOf = new Map<string, InventoryLocation[]>();
  for (const list of locationsByStore.values()) {
    for (const l of list) storeOf.set(l.id, list);
  }
  const stockOnly = (id: string, ticked: string[]) => {
    const siblings = storeOf.get(id) ?? [];
    const loc = siblings.find((l) => l.id === id);
    if (!loc || loc.type === "retail") return false;
    return siblings.some((l) => l.type === "retail" && ticked.includes(l.id));
  };
  const firstHome = (ticked: string[]) =>
    ticked.find((id) => !stockOnly(id, ticked)) ?? ticked[0] ?? null;
  const home =
    homeLocationId && !stockOnly(homeLocationId, locationIds)
      ? homeLocationId
      : firstHome(locationIds);

  const setLocations = (next: string[]) => {
    onLocationIdsChange(next);
    if (home && (!next.includes(home) || stockOnly(home, next))) {
      onHomeLocationIdChange(firstHome(next));
    }
  };

  const toggleStore = (storeId: string) => {
    const inStore = (locationsByStore.get(storeId) ?? []).map((l) => l.id);
    if (storeIds.includes(storeId)) {
      onStoreIdsChange(storeIds.filter((s) => s !== storeId));
      setLocations(locationIds.filter((id) => !inStore.includes(id)));
    } else {
      onStoreIdsChange([...storeIds, storeId]);
      setLocations([...new Set([...locationIds, ...inStore])]);
    }
  };

  const toggleLocation = (id: string) =>
    setLocations(
      locationIds.includes(id)
        ? locationIds.filter((l) => l !== id)
        : [...locationIds, id],
    );

  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="h-14 rounded-lg border bg-muted/40 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (stores.length === 0) {
    return <p className="text-sm text-muted-foreground">No stores found.</p>;
  }

  return (
    <div className="space-y-2">
      {stores.map((store, i) => {
        const checked = storeIds.includes(store.id);
        const storeLocations = locationsByStore.get(store.id) ?? [];
        const locationsLoading = results[i]?.isLoading;

        return (
          <div key={store.id} className="rounded-lg border">
            <label
              className={cn(
                "flex items-center justify-between p-3",
                !readOnly && "cursor-pointer",
              )}
            >
              <div className="flex items-center gap-3">
                {store.imageUrl ? (
                  <AppImage
                    width={28}
                    height={28}
                    src={store.imageUrl}
                    alt={store.name}
                    className="h-7 w-7 rounded-md object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-muted text-xs font-bold">
                    {store.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-sm font-medium">{store.name}</span>
              </div>
              <Checkbox
                checked={checked}
                disabled={readOnly}
                onCheckedChange={() => toggleStore(store.id)}
              />
            </label>

            {checked && (
              <div className="border-t px-3 py-2">
                {allLocations ? (
                  <p className="py-1 text-xs text-muted-foreground">
                    Works at every location in this store: their role has All
                    locations.
                    {storeLocations.some((l) => l.id === home) && (
                      <>
                        {" "}
                        Home:{" "}
                        <span className="text-foreground">
                          {storeLocations.find((l) => l.id === home)?.name}
                        </span>
                        .
                      </>
                    )}
                  </p>
                ) : locationsLoading ? (
                  <div className="h-8 rounded bg-muted/40 animate-pulse" />
                ) : storeLocations.length === 0 ? (
                  <p className="py-1 text-xs text-muted-foreground">
                    This store has no locations yet.
                  </p>
                ) : (
                  <div className="divide-y">
                    {storeLocations.map((loc) => {
                      const on = locationIds.includes(loc.id);
                      const isHome = on && loc.id === home;
                      const forStock = on && stockOnly(loc.id, locationIds);
                      return (
                        <div
                          key={loc.id}
                          className="flex items-center justify-between gap-3 py-1.5"
                        >
                          <label
                            className={cn(
                              "flex min-w-0 flex-1 items-center gap-2.5",
                              !readOnly && "cursor-pointer",
                            )}
                          >
                            <Checkbox
                              checked={on}
                              disabled={readOnly}
                              onCheckedChange={() => toggleLocation(loc.id)}
                            />
                            <span className="truncate text-sm">{loc.name}</span>
                          </label>
                          {isHome ? (
                            <Badge variant="outline">Home</Badge>
                          ) : forStock ? (
                            <span className="text-xs text-muted-foreground">
                              Stock work only
                            </span>
                          ) : on && !readOnly ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs text-muted-foreground"
                              onClick={() => onHomeLocationIdChange(loc.id)}
                            >
                              Make home
                            </Button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

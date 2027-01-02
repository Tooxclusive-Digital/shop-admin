"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";
import {
  fetchMyLocations,
  MY_LOCATIONS_KEY,
  saveCurrentLocation,
  useMyLocations,
  type MyLocations,
  type PersonLocation,
} from "@/features/location-access/location-access";

type StoreScope = {
  activeStoreId: string | null;
  setActiveStoreId: (id: string | null) => void;
  switching: boolean;
  /** The active store's configured currency (stores.defaultCurrency),
   * e.g. "GBP", "NGN" — falls back to "NGN" until stores have loaded or
   * if the active store somehow isn't in the accessible-stores list. */
  activeStoreCurrency: string;

  /** Every location the person works at, across their stores (all of
   * their stores' locations with locations.all). */
  myLocations: PersonLocation[];
  /** Their locations in the active store. */
  storeLocations: PersonLocation[];
  /** Where they're working, when that's in the active store. */
  currentLocation: PersonLocation | null;
  /** Moves them to one of their locations, switching store if needed.
   * Saved on their account, so it follows them across devices. */
  setCurrentLocationId: (id: string) => void;
  /** Their role works at every location (locations.all). */
  allLocations: boolean;
  locationsLoading: boolean;
};

const StoreScopeContext = createContext<StoreScope | null>(null);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getUserKey(session: any) {
  return session?.user?.id ?? session?.user?.email ?? null;
}

/**
 * The store and location the admin works in. Both come from the person's
 * account: the active store is the store of where they're working
 * (`GET /api/auth/my-locations`), not a value kept in the browser, so it
 * follows them from device to device. Switching store moves them to one
 * of their locations there, and switching location moves the store with
 * it. See docs/location-access/plan.md.
 */
export function StoreScopeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const { data: stores = [] } = useAccessibleStores();
  const {
    data: mine,
    isError: locationsFailed,
    isLoading: locationsLoading,
  } = useMyLocations();
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const router = useRouter();

  const userKey: string | null =
    status === "authenticated" ? getUserKey(session) : null;
  // A store the person switched to this session; the next person to sign
  // in on this tab doesn't inherit it.
  const [chosen, setChosen] = useState<{
    userKey: string;
    storeId: string | null;
  } | null>(null);
  const [switching, setSwitching] = useState(false);

  const myLocations = useMemo(() => mine?.locations ?? [], [mine]);
  const currentLocationId = mine?.currentLocationId ?? null;

  // Once stores and the person's locations have loaded: the store they
  // switched to, else the store of where they're working, else their
  // first store.
  const activeStoreId = useMemo(() => {
    if (!userKey || stores.length === 0) return null;
    if (!mine && !locationsFailed) return null;

    const storeIds = new Set(stores.map((s) => s.id));
    if (
      chosen &&
      chosen.userKey === userKey &&
      chosen.storeId &&
      storeIds.has(chosen.storeId)
    ) {
      return chosen.storeId;
    }
    const working = myLocations.find((l) => l.id === currentLocationId);
    return working && storeIds.has(working.storeId)
      ? working.storeId
      : stores[0].id;
  }, [
    userKey,
    stores,
    mine,
    locationsFailed,
    chosen,
    myLocations,
    currentLocationId,
  ]);

  // The store used to be kept in localStorage; it isn't any more.
  useEffect(() => {
    if (typeof window === "undefined" || !userKey) return;
    window.localStorage.removeItem(`activeStoreId:${userKey}`);
  }, [userKey]);

  const persistLocation = useCallback(
    async (id: string) => {
      try {
        const saved = await saveCurrentLocation(axios, id);
        queryClient.setQueryData<MyLocations>(MY_LOCATIONS_KEY, saved);
      } catch {
        // Not one of theirs any more (or offline): the screen still works
        // from the store; the next load picks their location again.
      }
    },
    [axios, queryClient],
  );

  const switchStore = useCallback(
    async (id: string | null, locationId?: string) => {
      setSwitching(true);
      if (userKey) setChosen({ userKey, storeId: id });

      // Only somewhere they can work: a store with shops refuses its
      // warehouse, and the store would be forgotten on the next load.
      const worksAt = (all: PersonLocation[]) =>
        all.filter((l) => l.storeId === id && l.workHere !== false);
      let inStore = worksAt(myLocations);
      if (id && inStore.length === 0) {
        // A store made just now: its location isn't in the list yet.
        const fresh = await queryClient
          .fetchQuery({
            queryKey: MY_LOCATIONS_KEY,
            queryFn: () => fetchMyLocations(axios),
            staleTime: 0,
          })
          .catch(() => null);
        inStore = worksAt(fresh?.locations ?? []);
      }
      const next =
        (locationId && inStore.find((l) => l.id === locationId)) ||
        inStore.find((l) => l.id === currentLocationId) ||
        inStore.find((l) => l.isHome) ||
        inStore[0];
      if (next && next.id !== currentLocationId) await persistLocation(next.id);

      // invalidate all cached queries so everything refetches for new store
      await queryClient.invalidateQueries();

      // refresh server components
      router.refresh();

      setSwitching(false);
    },
    [
      userKey,
      myLocations,
      currentLocationId,
      persistLocation,
      axios,
      queryClient,
      router,
    ],
  );

  const setActiveStoreId = useCallback(
    (id: string | null) => {
      if (id === activeStoreId) return;
      void switchStore(id);
    },
    [activeStoreId, switchStore],
  );

  const setCurrentLocationId = useCallback(
    (id: string) => {
      const target = myLocations.find((l) => l.id === id);
      if (!target || id === currentLocationId) return;
      if (target.storeId !== activeStoreId) {
        void switchStore(target.storeId, id);
        return;
      }
      void (async () => {
        await persistLocation(id);
        // Screens that work from the location refetch for the new one.
        await queryClient.invalidateQueries({
          predicate: (q) => q.queryKey[0] !== MY_LOCATIONS_KEY[0],
        });
      })();
    },
    [
      myLocations,
      currentLocationId,
      activeStoreId,
      switchStore,
      persistLocation,
      queryClient,
    ],
  );

  const activeStoreCurrency = useMemo(
    () => stores.find((s) => s.id === activeStoreId)?.defaultCurrency ?? "NGN",
    [stores, activeStoreId],
  );

  const storeLocations = useMemo(
    () => myLocations.filter((l) => l.storeId === activeStoreId),
    [myLocations, activeStoreId],
  );

  const currentLocation = useMemo(
    () => storeLocations.find((l) => l.id === currentLocationId) ?? null,
    [storeLocations, currentLocationId],
  );

  const value = useMemo(
    () => ({
      activeStoreId,
      setActiveStoreId,
      switching,
      activeStoreCurrency,
      myLocations,
      storeLocations,
      currentLocation,
      setCurrentLocationId,
      // If the person's locations can't load (an older backend), screens
      // show every location rather than none.
      allLocations: mine ? mine.allLocations : locationsFailed,
      locationsLoading,
    }),
    [
      activeStoreId,
      setActiveStoreId,
      switching,
      activeStoreCurrency,
      myLocations,
      storeLocations,
      currentLocation,
      setCurrentLocationId,
      mine,
      locationsFailed,
      locationsLoading,
    ],
  );

  return (
    <StoreScopeContext.Provider value={value}>
      {children}
    </StoreScopeContext.Provider>
  );
}

export function useStoreScope() {
  const ctx = useContext(StoreScopeContext);
  if (!ctx) {
    throw new Error("useStoreScope must be used within StoreScopeProvider");
  }
  return ctx;
}

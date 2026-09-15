"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";

type StoreScope = {
  activeStoreId: string | null;
  setActiveStoreId: (id: string | null) => void;
  switching: boolean;
  /** The active store's configured currency (stores.defaultCurrency),
   * e.g. "GBP", "NGN" — falls back to "NGN" until stores have loaded or
   * if the active store somehow isn't in the accessible-stores list. */
  activeStoreCurrency: string;
};

const StoreScopeContext = createContext<StoreScope | null>(null);

function buildStorageKey(userKey: string) {
  return `activeStoreId:${userKey}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getUserKey(session: any) {
  return session?.user?.id ?? session?.user?.email ?? null;
}

export function StoreScopeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const { data: stores = [] } = useAccessibleStores();
  const queryClient = useQueryClient();
  const router = useRouter();

  const [activeStoreId, setActiveStoreIdRaw] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);

  const lastUserKeyRef = useRef<string | null>(null);

  // Bootstrap active store when session becomes available or stores change
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (status !== "authenticated") {
      setActiveStoreId(null);
      lastUserKeyRef.current = null;
      return;
    }

    const userKey = getUserKey(session);
    if (!userKey) return;

    const userChanged = lastUserKeyRef.current !== userKey;
    if (userChanged) {
      lastUserKeyRef.current = userKey;
    }

    // Stores haven't loaded yet (useAccessibleStores still resolving) —
    // do nothing rather than treating an empty list as "stored value is
    // invalid" and clobbering it with a fallback. This effect reruns once
    // `stores` actually populates.
    if (stores.length === 0) return;

    const storageKey = buildStorageKey(userKey);
    const stored = window.localStorage.getItem(storageKey);
    const storeIds = new Set(stores.map((s) => s.id));
    const storedIsValid = stored && storeIds.has(stored);

    const nextId = storedIsValid ? stored! : stores[0].id;

    setActiveStoreIdRaw((prev) => (prev === nextId ? prev : nextId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, status, stores]);

  // Persist active store per user
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (status !== "authenticated") return;

    const userKey = getUserKey(session);
    if (!userKey) return;

    // Only ever write a real id. On a hard reload this effect runs while
    // activeStoreId is still null and the accessible-stores query is in
    // flight — clearing the key there wiped the merchant's choice before
    // the bootstrap effect below could read it, so every refresh landed
    // back on stores[0]. Clearing on sign-out is handled by the
    // status check above.
    if (!activeStoreId) return;

    window.localStorage.setItem(buildStorageKey(userKey), activeStoreId);
  }, [activeStoreId, session, status]);

  const setActiveStoreId = useCallback(
    async (id: string | null) => {
      if (id === activeStoreId) return;

      setSwitching(true);
      setActiveStoreIdRaw(id);

      // invalidate all cached queries so everything refetches for new store
      await queryClient.invalidateQueries();

      // refresh server components
      router.refresh();

      setSwitching(false);
    },
    [activeStoreId, queryClient, router],
  );

  const activeStoreCurrency = useMemo(
    () => stores.find((s) => s.id === activeStoreId)?.defaultCurrency ?? "NGN",
    [stores, activeStoreId],
  );

  const value = useMemo(
    () => ({
      activeStoreId,
      setActiveStoreId,
      switching,
      activeStoreCurrency,
    }),
    [activeStoreId, setActiveStoreId, switching, activeStoreCurrency],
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

"use client";

import { useCallback, useRef, useSyncExternalStore } from "react";

/**
 * State backed by browser storage, surviving reloads.
 *
 * localStorage by default: kept until the merchant changes it. Pass
 * `{ storage: "session" }` for state that should last only as long as the
 * tab, so a new tab starts from the default.
 *
 * useSyncExternalStore rather than useState + a restore effect: the
 * effect version has to setState during hydration, which the React
 * Compiler rejects (react-hooks/set-state-in-effect) because it
 * cascades a second render on every mount. This reads the stored value
 * during render instead, and takes a separate server snapshot so SSR
 * and first paint both see the default — localStorage does not exist on
 * the server, and disagreeing about it is a hydration mismatch.
 *
 * Writes notify every hook instance sharing the key, so two components
 * reading the same preference stay in step without lifting state.
 */

const listeners = new Map<string, Set<() => void>>();

function subscribe(key: string, onChange: () => void) {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key)!.add(onChange);

  // Another tab writing the same key: `storage` fires only in OTHER
  // tabs, which is exactly the case the in-process listeners above miss.
  const onStorage = (e: StorageEvent) => {
    if (e.key === key) onChange();
  };
  window.addEventListener("storage", onStorage);

  return () => {
    listeners.get(key)?.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function emit(key: string) {
  listeners.get(key)?.forEach((fn) => fn());
}

export type PersistedStorage = "local" | "session";

function storageFor(kind: PersistedStorage): Storage {
  return kind === "session" ? window.sessionStorage : window.localStorage;
}

export function usePersistedState<T>(
  key: string,
  defaultValue: T,
  { storage = "local" }: { storage?: PersistedStorage } = {},
): [T, (v: T) => void] {
  // getSnapshot must return a stable reference for an unchanged value,
  // or React re-renders forever. The raw string is what's compared;
  // the parsed value is cached against it.
  const cache = useRef<{ raw: string | null; value: T }>({
    raw: null,
    value: defaultValue,
  });

  const getSnapshot = useCallback(() => {
    let raw: string | null = null;
    try {
      raw = storageFor(storage).getItem(key);
    } catch {
      // Private mode, or site data blocked — fall through to the default.
      return defaultValue;
    }

    if (raw === null) return defaultValue;
    if (raw === cache.current.raw) return cache.current.value;

    try {
      const parsed = JSON.parse(raw) as T;
      cache.current = { raw, value: parsed };
      return parsed;
    } catch {
      // Corrupt or hand-edited — treat as unset rather than throwing
      // during render.
      return defaultValue;
    }
  }, [key, defaultValue, storage]);

  const value = useSyncExternalStore(
    useCallback((onChange: () => void) => subscribe(key, onChange), [key]),
    getSnapshot,
    () => defaultValue,
  );

  const set = useCallback(
    (v: T) => {
      try {
        storageFor(storage).setItem(key, JSON.stringify(v));
      } catch {
        // Quota or private mode: the write is lost, but emitting still
        // updates this session so the UI responds to the click.
      }
      emit(key);
    },
    [key, storage],
  );

  return [value, set];
}

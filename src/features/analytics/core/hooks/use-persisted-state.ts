"use client";

import { useCallback, useEffect, useState } from "react";

export function usePersistedState<T>(
  key: string,
  defaultValue: T,
): [T, (v: T) => void] {
  // Always start with defaultValue so server and client first render match.
  const [state, setState] = useState<T>(defaultValue);

  // After hydration, restore the persisted value if one exists.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(key);
      if (stored !== null) setState(JSON.parse(stored) as T);
    } catch {
      // ignore parse / quota errors
    }
  }, [key]);

  // Write to localStorage when the user explicitly changes the value.
  const set = useCallback(
    (v: T) => {
      setState(v);
      try {
        window.localStorage.setItem(key, JSON.stringify(v));
      } catch {
        // ignore quota / private mode
      }
    },
    [key],
  );

  return [state, set];
}

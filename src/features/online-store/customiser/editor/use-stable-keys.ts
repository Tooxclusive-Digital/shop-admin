"use client";

import * as React from "react";

const newKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

/**
 * A stable React key per item of a list whose items have no id (quotes,
 * features), so a moved item animates to its new place instead of the
 * rows swapping their text. Call swap/removeAt alongside the change to
 * the items; added items get keys on the next render.
 */
export function useStableKeys(count: number) {
  const [keys, setKeys] = React.useState<string[]>(() =>
    Array.from({ length: count }, newKey),
  );

  // Adjusting state while rendering, React's pattern for keeping state in
  // step with a prop: the list grew or shrank outside swap/removeAt.
  if (keys.length !== count) {
    setKeys(
      keys.length < count
        ? [...keys, ...Array.from({ length: count - keys.length }, newKey)]
        : keys.slice(0, count),
    );
  }

  return {
    keys,
    swap: (i: number, j: number) =>
      setKeys((k) => {
        const next = [...k];
        [next[i], next[j]] = [next[j], next[i]];
        return next;
      }),
    removeAt: (i: number) => setKeys((k) => k.filter((_, x) => x !== i)),
  };
}

"use client";

import { useMemo } from "react";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

/**
 * Narrows a screen's list of the active store's locations to the ones the
 * signed-in person works at (all of them with locations.all), and picks
 * where it should start: where they're working, else their home, else
 * the first. `showPicker` is false when there's nothing to choose.
 * See docs/location-access/plan.md.
 */
export function usePersonLocations<T>(
  locations: T[],
  idOf: (location: T) => string,
  /** For selling (a new order, a quote becoming an order): leave out a
   * warehouse where the store has shops. Stock screens keep it. */
  opts: { selling?: boolean } = {},
) {
  const { allLocations, storeLocations, currentLocation, locationsLoading } =
    useStoreScope();
  const selling = !!opts.selling;

  const mine = useMemo(() => {
    const stockOnly = new Set(
      selling
        ? storeLocations.filter((l) => l.workHere === false).map((l) => l.id)
        : [],
    );
    if (allLocations) {
      return locations.filter((l) => !stockOnly.has(idOf(l)));
    }
    const ids = new Set(storeLocations.map((l) => l.id));
    return locations.filter((l) => ids.has(idOf(l)) && !stockOnly.has(idOf(l)));
    // idOf is a field accessor; callers pass a new arrow each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allLocations, locations, storeLocations, selling]);

  const has = (id: string | undefined | null) =>
    !!id && mine.some((l) => idOf(l) === id);
  const home = storeLocations.find((l) => l.isHome)?.id;

  const preferredId: string | null = has(currentLocation?.id)
    ? currentLocation!.id
    : has(home)
      ? home!
      : mine[0]
        ? idOf(mine[0])
        : null;

  return {
    /** The locations this person can pick here. */
    mine,
    preferredId,
    showPicker: mine.length > 1,
    loading: locationsLoading,
  };
}

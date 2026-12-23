"use client";

import { useSyncExternalStore } from "react";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";

/** The first day without snow. It stops by itself, with nothing to remove in a hurry. */
const SNOW_ENDS = Date.parse("2027-01-02T00:00:00+01:00");

const nothingToWatch = () => () => {};

/** Whether it's the season, and whether this browser wants the snow on Home. */
export function useHolidaySnow() {
  // Asked in the browser only, so a page built on the last day can't disagree.
  const inSeason = useSyncExternalStore(
    nothingToWatch,
    () => Date.now() < SNOW_ENDS,
    () => false,
  );
  const [wanted, setWanted] = usePersistedState("home:snow", true);
  return { inSeason, wanted, setWanted };
}

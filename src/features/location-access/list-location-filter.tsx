"use client";

import { useSyncExternalStore } from "react";
import { MapPin } from "lucide-react";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

const ALL = "all";

/**
 * The list location chosen in this browser tab: one choice shared by every
 * list (orders, quotes, invoices, payments) and the sidebar's counts, so
 * picking All locations on Orders still holds on Quotes. Kept for the tab's
 * session; a new tab starts again from where the person is working.
 */
type Chosen = {
  storeId: string | null;
  /** Where the person was working when they chose: changing that in the
   * top bar moves the lists with it. */
  workingId: string | null;
  value: string;
} | null;

const STORAGE_KEY = "list-location";
const listeners = new Set<() => void>();

function readStored(): Chosen {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "null");
  } catch {
    return null;
  }
}

let chosenNow: Chosen = readStored();

function setChosen(next: Chosen) {
  chosenNow = next;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode or storage off: the choice still holds until reload.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Which location the lists show. It starts at where the person is working
 * (the top bar) and can move to another of their locations or to all of
 * them; the choice is shared by every list in the tab. Records with no
 * location show under every choice.
 */
export function useListLocation() {
  const { activeStoreId, storeLocations, currentLocation } = useStoreScope();
  const chosen = useSyncExternalStore(
    subscribe,
    () => chosenNow,
    () => null,
  );

  const workingId = currentLocation?.id ?? null;
  const fallback =
    workingId ??
    storeLocations.find((l) => l.isHome)?.id ??
    (storeLocations.length === 1 ? storeLocations[0].id : ALL);
  const stillValid =
    !!chosen &&
    chosen.storeId === activeStoreId &&
    chosen.workingId === workingId &&
    (chosen.value === ALL || storeLocations.some((l) => l.id === chosen.value));
  const value = stillValid ? chosen.value : fallback;

  return {
    value,
    setValue: (v: string) =>
      setChosen({ storeId: activeStoreId, workingId, value: v }),
    /** For the list's query: undefined means every location. */
    locationId: value === ALL ? undefined : value,
    locations: storeLocations,
  };
}

export function ListLocationFilter({
  value,
  onChange,
  locations,
}: {
  value: string;
  onChange: (value: string) => void;
  locations: { id: string; name: string }[];
}) {
  // Someone who works at one location only ever sees that one: the top
  // bar already says which, so a dropdown here would offer nothing.
  if (locations.length <= 1) return null;

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label="Location"
        className="w-auto gap-1.5 px-3 text-sm font-medium sm:px-4"
      >
        <MapPin className="size-3.5 text-muted-foreground" />
        {/* "Showing", where the top bar says where you're working: one
            is what this list shows, the other where you are. */}
        <span className="hidden font-normal text-muted-foreground sm:inline">
          Showing
        </span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start">
        {locations.map((l) => (
          <SelectItem key={l.id} value={l.id}>
            {l.name}
          </SelectItem>
        ))}
        <SelectSeparator />
        <SelectItem value={ALL}>All locations</SelectItem>
      </SelectContent>
    </Select>
  );
}

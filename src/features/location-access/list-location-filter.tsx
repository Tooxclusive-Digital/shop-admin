"use client";

import { useState } from "react";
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
 * Which location a list (orders, quotes, invoices, payments) shows. It
 * starts at where the person is working and can move to another of their
 * locations or to all of them. Not saved: each visit starts at their
 * location again. Records with no location show under every choice.
 */
export function useListLocation() {
  const { activeStoreId, storeLocations, currentLocation } = useStoreScope();
  const [chosen, setChosen] = useState<{
    storeId: string | null;
    value: string;
  } | null>(null);

  const fallback =
    currentLocation?.id ??
    storeLocations.find((l) => l.isHome)?.id ??
    (storeLocations.length === 1 ? storeLocations[0].id : ALL);
  const stillValid =
    !!chosen &&
    chosen.storeId === activeStoreId &&
    (chosen.value === ALL || storeLocations.some((l) => l.id === chosen.value));
  const value = stillValid ? chosen.value : fallback;

  return {
    value,
    setValue: (v: string) => setChosen({ storeId: activeStoreId, value: v }),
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
  if (locations.length === 0) return null;

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label="Location"
        className="h-8 w-auto gap-1.5 text-sm font-medium"
      >
        <MapPin className="size-3.5 text-muted-foreground" />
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

"use client";

import { useMemo, useState } from "react";
import { Country, State } from "country-state-city";
import { Check, ChevronsUpDown, Plus, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/ui/command";
import { cn } from "@/lib/utils";

/** A region an option delivers to. countryCode is null for a region
 *  typed in by hand, which isn't in the bundled list. */
export type PickedRegion = { name: string; countryCode: string | null };

type RegionEntry = {
  isoCode: string;
  name: string;
  countryCode: string;
  countryName: string;
  flag: string;
};

// Other countries only show up once the merchant searches.
const MIN_QUERY_FOR_OTHER_COUNTRIES = 2;
const MAX_OTHER_COUNTRY_RESULTS = 50;

let allRegionsCache: RegionEntry[] | null = null;

// ~5k regions — built on first search, not on import.
function allRegions(): RegionEntry[] {
  if (!allRegionsCache) {
    const countries = new Map(
      Country.getAllCountries().map((c) => [c.isoCode, c]),
    );
    allRegionsCache = State.getAllStates().map((s) => {
      const country = countries.get(s.countryCode);
      return {
        isoCode: s.isoCode,
        name: s.name,
        countryCode: s.countryCode,
        countryName: country?.name ?? s.countryCode,
        flag: country?.flag ?? "",
      };
    });
  }
  return allRegionsCache;
}

/**
 * Stores don't record a country, only a currency. National ISO 4217 codes
 * start with the country's ISO 3166 code (NGN → NG, GHS → GH), which is
 * enough to put the merchant's own regions first. Shared currencies
 * (EUR, XOF) give no match, and the picker then works by search alone.
 */
export function homeCountryFromCurrency(
  currency: string | null | undefined,
): string | null {
  const code = currency?.slice(0, 2).toUpperCase();
  return code && Country.getCountryByCode(code) ? code : null;
}

/** For options saved before regions carried a country: claim a name for
 *  the home country when it's one of its regions, else treat it as typed. */
export function toPickedRegion(
  name: string,
  savedCountryCode: string | null | undefined,
  homeCountry: string | null,
): PickedRegion {
  if (savedCountryCode) return { name, countryCode: savedCountryCode };
  const lower = name.toLowerCase();
  const inHome =
    homeCountry &&
    State.getStatesOfCountry(homeCountry).some(
      (s) => s.name.toLowerCase() === lower,
    );
  return { name, countryCode: inHome ? homeCountry : null };
}

const sameRegion = (a: PickedRegion, b: PickedRegion) =>
  a.countryCode === b.countryCode &&
  a.name.toLowerCase() === b.name.toLowerCase();

export function RegionPicker({
  value,
  onChange,
  homeCountry,
}: {
  value: PickedRegion[];
  onChange: (v: PickedRegion[]) => void;
  homeCountry: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const home = useMemo(
    () => (homeCountry ? Country.getCountryByCode(homeCountry) : undefined),
    [homeCountry],
  );
  const homeRegions = useMemo(
    () => (homeCountry ? State.getStatesOfCountry(homeCountry) : []),
    [homeCountry],
  );

  const homeMatches =
    !q || home?.name.toLowerCase().includes(q)
      ? homeRegions
      : homeRegions.filter((s) => s.name.toLowerCase().includes(q));

  // Typing a country's name lists its regions, too.
  const otherMatches = useMemo(() => {
    if (q.length < MIN_QUERY_FOR_OTHER_COUNTRIES) return [];
    return allRegions()
      .filter(
        (r) =>
          r.countryCode !== homeCountry &&
          (r.name.toLowerCase().includes(q) ||
            r.countryName.toLowerCase().includes(q)),
      )
      .slice(0, MAX_OTHER_COUNTRY_RESULTS);
  }, [q, homeCountry]);

  const isPicked = (r: PickedRegion) => value.some((v) => sameRegion(v, r));

  const toggle = (r: PickedRegion) =>
    onChange(
      isPicked(r) ? value.filter((v) => !sameRegion(v, r)) : [...value, r],
    );

  // Closes on every pick; the chips below show what's been added.
  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const pick = (r: PickedRegion) => {
    toggle(r);
    close();
  };

  // Offer the typed text as-is for places the list doesn't have
  // ("Lekki", "Mainland") unless it already names a listed or picked one.
  const typed = query.trim();
  const canAddTyped =
    !!typed &&
    !homeMatches.some((s) => s.name.toLowerCase() === q) &&
    !otherMatches.some((r) => r.name.toLowerCase() === q) &&
    !value.some((v) => v.name.toLowerCase() === q);

  const addTyped = () => {
    onChange([...value, { name: typed, countryCode: null }]);
    close();
  };

  const regionLabel = (r: PickedRegion) => {
    if (!r.countryCode || r.countryCode === homeCountry) return r.name;
    const country = Country.getCountryByCode(r.countryCode);
    return country ? `${r.name} · ${country.name}` : r.name;
  };

  const nothingToShow =
    homeMatches.length === 0 && otherMatches.length === 0 && !canAddTyped;

  return (
    <div className="space-y-2">
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setQuery("");
        }}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal"
          >
            <span className="truncate text-sm">
              {value.length === 0 ? (
                <span className="text-muted-foreground">All regions</span>
              ) : (
                `${value.length} region${value.length === 1 ? "" : "s"} selected`
              )}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="min-w-(--radix-popover-trigger-width) w-full p-0"
          align="start"
        >
          <Command shouldFilter={false}>
            <CommandInput
              value={query}
              onValueChange={setQuery}
              placeholder={
                home
                  ? `Search ${home.name} or any country…`
                  : "Search states and regions…"
              }
            />
            <CommandList className="max-h-72">
              {nothingToShow && (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                  {q.length < MIN_QUERY_FOR_OTHER_COUNTRIES
                    ? "Type to search for a state or region."
                    : "No state or region found."}
                </p>
              )}

              {homeMatches.length > 0 && home && (
                <CommandGroup heading={`${home.flag} ${home.name}`}>
                  {homeMatches.map((s) => {
                    const region = { name: s.name, countryCode: homeCountry };
                    return (
                      <CommandItem
                        key={`${s.countryCode}:${s.isoCode}`}
                        value={`${s.countryCode}:${s.isoCode}`}
                        onSelect={() => pick(region)}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            isPicked(region) ? "opacity-100" : "opacity-0",
                          )}
                        />
                        <span className="text-sm">{s.name}</span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              )}

              {otherMatches.length > 0 && (
                <CommandGroup heading={home ? "Other countries" : undefined}>
                  {otherMatches.map((r) => {
                    const region = {
                      name: r.name,
                      countryCode: r.countryCode,
                    };
                    return (
                      <CommandItem
                        key={`${r.countryCode}:${r.isoCode}`}
                        value={`${r.countryCode}:${r.isoCode}`}
                        onSelect={() => pick(region)}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            isPicked(region) ? "opacity-100" : "opacity-0",
                          )}
                        />
                        <span className="text-sm">
                          {r.name}
                          <span className="text-muted-foreground">
                            {" "}
                            · {r.flag} {r.countryName}
                          </span>
                        </span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              )}

              {/* Last, so Enter on "lag" picks Lagos rather than adding
                  "lag" — cmdk highlights the first item. */}
              {canAddTyped && (
                <CommandGroup>
                  <CommandItem value="__typed__" onSelect={addTyped}>
                    <Plus className="mr-2 h-4 w-4" />
                    <span className="text-sm">Add “{typed}”</span>
                  </CommandItem>
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pb-2">
          {value.map((r) => (
            <span
              key={`${r.countryCode ?? "typed"}:${r.name}`}
              className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-1 text-xs font-medium text-primary-foreground"
            >
              {regionLabel(r)}
              <button
                type="button"
                onClick={() => toggle(r)}
                className="text-primary-foreground/70 hover:text-primary-foreground"
                aria-label={`Remove ${r.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Country, State } from "country-state-city";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/shared/ui/command";
import { Input } from "@/shared/ui/input";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Full ISO country list (country-state-city, bundled — no network call).
const ALL_COUNTRIES = Country.getAllCountries();

/**
 * Country picker backed by country-state-city's bundled ISO list. Set
 * allowAny to show an "Any country" option that clears the value
 * (shipping-option rules that apply everywhere) — leave it off for forms
 * where a country is always required (addresses, locations).
 */
export function CountrySelect({
  value,
  onChange,
  allowAny = false,
  className,
}: {
  value: string | undefined;
  onChange: (isoCode: string | undefined) => void;
  allowAny?: boolean;
  /** For the trigger, e.g. to match the height of the inputs beside it. */
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = useMemo(
    () => ALL_COUNTRIES.find((c) => c.isoCode === value),
    [value],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "h-10 w-full justify-between px-4 font-normal",
            className,
          )}
        >
          <span className="truncate text-sm">
            {selected ? (
              `${selected.flag} ${selected.name}`
            ) : (
              <span className="text-muted-foreground">
                {allowAny ? "Any country" : "Select a country"}
              </span>
            )}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="min-w-(--radix-popover-trigger-width) w-full p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder="Search countries…" />
          <CommandEmpty>No country found.</CommandEmpty>
          <CommandGroup className="max-h-72 overflow-auto">
            {allowAny && (
              <CommandItem
                value="__any__"
                onSelect={() => {
                  onChange(undefined);
                  setOpen(false);
                }}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4",
                    !value ? "opacity-100" : "opacity-0",
                  )}
                />
                <span className="text-sm">Any country</span>
              </CommandItem>
            )}
            {ALL_COUNTRIES.map((c) => (
              <CommandItem
                key={c.isoCode}
                value={c.name}
                onSelect={() => {
                  onChange(c.isoCode);
                  setOpen(false);
                }}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4",
                    value === c.isoCode ? "opacity-100" : "opacity-0",
                  )}
                />
                <span className="text-sm">
                  {c.flag} {c.name}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/**
 * States/provinces picker for a given ISO country code, backed by
 * country-state-city's data. Supports single or multi-select — multi
 * for shipping-zone rules covering several regions, single for a
 * one-state address/location field.
 */
export function StatesSelector({
  countryCode,
  value,
  onChange,
  singleSelect = false,
  className,
}: {
  countryCode: string;
  value: string[];
  onChange: (v: string[]) => void;
  singleSelect?: boolean;
  /** For the trigger, e.g. to match the height of the inputs beside it. */
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const states = useMemo(
    () => State.getStatesOfCountry(countryCode),
    [countryCode],
  );

  const label =
    value.length === 0
      ? null
      : value.length <= 3
        ? value.join(", ")
        : `${value.slice(0, 3).join(", ")} +${value.length - 3} more`;

  const toggle = (name: string) => {
    if (singleSelect) {
      onChange(value.includes(name) ? [] : [name]);
      setOpen(false);
      return;
    }
    onChange(
      value.includes(name)
        ? value.filter((s) => s !== name)
        : [...value, name],
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "h-10 w-full justify-between px-4 font-normal",
            className,
          )}
        >
          <span className="truncate text-sm">
            {label ?? (
              <span className="text-muted-foreground">
                {singleSelect ? "Select a state/region" : "All states/regions"}
              </span>
            )}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="min-w-(--radix-popover-trigger-width) w-full p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder="Search states/regions…" />
          <CommandEmpty>No state/region found.</CommandEmpty>
          <CommandGroup className="max-h-72 overflow-auto">
            {states.map((s) => (
              <CommandItem
                key={s.isoCode}
                value={s.name}
                onSelect={() => toggle(s.name)}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4",
                    value.includes(s.name) ? "opacity-100" : "opacity-0",
                  )}
                />
                <span className="text-sm">{s.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Free-text region tags — the fallback for a country with no state/
 * province data in country-state-city (small nations, territories), so
 * those forms still get a usable input instead of an empty picker.
 */
export function RegionsInput({
  value,
  onChange,
  singleSelect = false,
  placeholder = "e.g. Lagos, Accra, Nairobi",
}: {
  value: string[];
  onChange: (v: string[]) => void;
  singleSelect?: boolean;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");

  const addRegion = (raw: string) => {
    const region = raw.trim();
    if (!region) return;
    if (singleSelect) {
      onChange([region]);
    } else if (!value.includes(region)) {
      onChange([...value, region]);
    }
    setDraft("");
  };

  const removeRegion = (region: string) => {
    onChange(value.filter((r) => r !== region));
  };

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((region) => (
            <span
              key={region}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-full bg-accent"
            >
              {region}
              <button
                type="button"
                onClick={() => removeRegion(region)}
                className="text-muted-foreground hover:text-foreground"
                aria-label={`Remove ${region}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      {(!singleSelect || value.length === 0) && (
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addRegion(draft);
            }
          }}
          onBlur={() => addRegion(draft)}
          placeholder={placeholder}
        />
      )}
    </div>
  );
}

/** True if country-state-city has state/province data for this country. */
export function hasStatesData(countryCode: string | undefined): boolean {
  if (!countryCode) return false;
  return State.getStatesOfCountry(countryCode).length > 0;
}

/**
 * Full country name for an ISO code — CountrySelect's value/onChange is
 * ISO-code-based (StatesSelector needs the code to look up states), but
 * forms that persist a plain "country" field (addresses, locations) want
 * the readable name saved, not the code, so this is the conversion point
 * at submit time.
 */
export function countryNameFromCode(
  isoCode: string | undefined,
): string | undefined {
  if (!isoCode) return undefined;
  return ALL_COUNTRIES.find((c) => c.isoCode === isoCode)?.name;
}

/**
 * Reverse lookup for prefilling CountrySelect from a stored country
 * name (e.g. loading an existing address for edit). Only matches an
 * exact name from the ISO list — free-typed legacy values or names
 * saved before this picker existed won't resolve, and the picker is
 * left unset rather than guessing.
 */
export function countryCodeFromName(
  name: string | undefined,
): string | undefined {
  if (!name) return undefined;
  return ALL_COUNTRIES.find(
    (c) => c.name.toLowerCase() === name.trim().toLowerCase(),
  )?.isoCode;
}

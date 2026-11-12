"use client";

import * as React from "react";
import Image from "next/image";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { cn } from "@/lib/utils";

export type StoreSelectItem = {
  id: string;
  name: string;
  imageUrl?: string | null;
  imageAltText?: string | null;
  defaultCurrency?: string | null;
};

type StoreSwitcherProps = {
  stores: StoreSelectItem[];
  value: string | null;
  onChange: (storeId: string) => void;
  placeholder?: string;
  className?: string;
  /** The person's locations in the active store, and where they're
   * working: shown beside the store, and pickable when there's more than
   * one. */
  locations?: { id: string; name: string }[];
  locationId?: string | null;
  onLocationChange?: (locationId: string) => void;
};

export function StoreSwitcher({
  stores,
  value,
  onChange,
  placeholder = "Choose a store",
  className,
  locations = [],
  locationId = null,
  onLocationChange,
}: StoreSwitcherProps) {
  const [open, setOpen] = React.useState(false);

  const active = React.useMemo(
    () => (value ? stores.find((s) => s.id === value) : undefined),
    [stores, value],
  );

  const location = locations.find((l) => l.id === locationId);
  const pickLocation = locations.length > 1 && !!onLocationChange;
  const isSingle = stores.length === 1 && !pickLocation;

  // Single store — just the name, with its logo if it has one. A grey
  // placeholder square and the currency pill repeated facts a merchant
  // with one store never needs reminding of; the dropdown below keeps
  // both, where telling stores apart is the point.
  if (isSingle) {
    return (
      <div className={cn("flex h-10 items-center gap-2 px-3", className)}>
        {active?.imageUrl ? (
          <Image
            src={active.imageUrl}
            alt={active.imageAltText || active.name}
            width={20}
            height={20}
            className="object-cover rounded-md"
          />
        ) : null}
        <span className="truncate text-sm font-semibold">
          {active?.name ?? placeholder}
        </span>
        {location ? (
          <span
            className="hidden min-w-0 truncate text-sm text-muted-foreground sm:block"
            title={`Working at ${location.name}`}
          >
            · {location.name}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            className="group justify-between w-full h-9 px-3 bg-transparent shadow-none text-sidebar-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <div className="flex items-center min-w-0 gap-3">
              {active?.imageUrl ? (
                <Image
                  src={active.imageUrl}
                  alt={active.imageAltText || active.name}
                  width={20}
                  height={20}
                  className="object-cover rounded-md"
                />
              ) : (
                <div className="rounded-md h-7 w-7 bg-muted" />
              )}

              <div className="min-w-0 text-left flex items-center gap-1.5">
                <div className="max-w-40 shrink-0 truncate text-xs font-extrabold">
                  {active?.name ?? placeholder}
                </div>
                {active?.defaultCurrency ? (
                  <span className="shrink-0 rounded-full bg-sidebar-accent px-1.5 py-0.5 text-[10px] font-semibold text-sidebar-foreground/80">
                    {active.defaultCurrency}
                  </span>
                ) : null}
                {location ? (
                  <span
                    className="hidden min-w-0 truncate text-xs text-muted-foreground sm:block"
                    title={`Working at ${location.name}`}
                  >
                    · {location.name}
                  </span>
                ) : null}
              </div>
            </div>

            <ChevronsUpDown className="w-4 h-4 text-sidebar-foreground/60 group-hover:text-accent-foreground" />
          </Button>
        </PopoverTrigger>

        <PopoverContent align="start" className="w-[240px] p-2">
          {stores.length > 1 && (
            <>
              <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                Select a store
              </div>

              <div className="overflow-auto max-h-60">
                {stores.map((store) => {
                  const selected = store.id === value;
                  return (
                    <button
                      key={store.id}
                      type="button"
                      onClick={() => {
                        onChange(store.id);
                        setOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-muted/60",
                        selected && "bg-muted/60",
                      )}
                    >
                      {store.imageUrl ? (
                        <Image
                          src={store.imageUrl}
                          alt={store.imageAltText || store.name}
                          width={32}
                          height={32}
                          className="object-cover rounded-md"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-md bg-muted" />
                      )}

                      <div className="flex-1 min-w-0 flex items-center gap-1.5">
                        <div className="text-sm font-medium truncate">
                          {store.name}
                        </div>
                        {store.defaultCurrency ? (
                          <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {store.defaultCurrency}
                          </span>
                        ) : null}
                      </div>

                      {selected ? <Check className="w-4 h-4" /> : null}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {pickLocation && (
            <div className={cn(stores.length > 1 && "mt-1 border-t pt-1")}>
              <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                Working at
              </div>
              <div className="overflow-auto max-h-60">
                {locations.map((loc) => {
                  const selected = loc.id === locationId;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        onLocationChange?.(loc.id);
                        setOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted/60",
                        selected && "bg-muted/60",
                      )}
                    >
                      <span className="truncate">{loc.name}</span>
                      {selected ? <Check className="w-4 h-4 shrink-0" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}

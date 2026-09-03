"use client";

import { useState } from "react";
import { Check, Palette } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { useColors } from "../hooks/use-colors";

/**
 * Maps one existing option value to a palette colour.
 *
 * Products built before the palette existed have productColorId = null,
 * so their storefront swatches still come from name-guessing. Rather
 * than a migration that guesses on the merchant's behalf, this lets
 * them correct a value in place — and the suggestion below does the
 * obvious matching for them.
 */
export function ValueColourPicker({
  value,
  currentColorId,
  onPick,
  disabled,
}: {
  /** The option value's text, e.g. "Bordeaux". */
  value: string;
  currentColorId?: string | null;
  onPick: (colorId: string | null) => void;
  disabled?: boolean;
}) {
  const { data: colors } = useColors();
  const [open, setOpen] = useState(false);

  const current = colors?.find((c) => c.id === currentColorId);

  // A value named the same as a palette colour is almost certainly that
  // colour, so it is offered first rather than made them search.
  const suggestion =
    !current &&
    colors?.find(
      (c) => c.name.trim().toLowerCase() === value.trim().toLowerCase(),
    );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={
            current ? `Colour: ${current.name}` : `Set a colour for ${value}`
          }
          title={current ? `${current.name} · ${current.hex}` : "Set colour"}
          className="flex size-5 shrink-0 items-center justify-center rounded border border-border transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
          style={current ? { backgroundColor: current.hex } : undefined}
        >
          {!current && (
            <Palette
              className={
                suggestion
                  ? "size-3 text-primary"
                  : "size-3 text-muted-foreground/60"
              }
            />
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        className="w-56 p-0"
        align="start"
        side="bottom"
        avoidCollisions={false}
      >
        <Command>
          <CommandInput placeholder="Search colours…" />
          <CommandList>
            <CommandEmpty>
              <span className="text-sm text-muted-foreground">
                No colour found.
              </span>
            </CommandEmpty>

            {suggestion && (
              <CommandGroup heading="Suggested">
                <CommandItem
                  value={`suggested-${suggestion.name}`}
                  onSelect={() => {
                    onPick(suggestion.id);
                    setOpen(false);
                  }}
                  className="gap-2"
                >
                  <span
                    aria-hidden
                    style={{ backgroundColor: suggestion.hex }}
                    className="size-4 shrink-0 rounded border border-border"
                  />
                  <span className="flex-1">{suggestion.name}</span>
                </CommandItem>
              </CommandGroup>
            )}

            <CommandGroup heading={suggestion ? "All colours" : undefined}>
              {current && (
                <CommandItem
                  value="__clear__"
                  onSelect={() => {
                    onPick(null);
                    setOpen(false);
                  }}
                  className="gap-2 text-muted-foreground"
                >
                  <span className="size-4 shrink-0 rounded border border-dashed border-border" />
                  Clear colour
                </CommandItem>
              )}

              {(colors ?? []).map((colour) => (
                <CommandItem
                  key={colour.id}
                  value={colour.name}
                  onSelect={() => {
                    onPick(colour.id);
                    setOpen(false);
                  }}
                  className="gap-2"
                >
                  <span
                    aria-hidden
                    style={{ backgroundColor: colour.hex }}
                    className="size-4 shrink-0 rounded border border-border"
                  />
                  <span className="flex-1">{colour.name}</span>
                  {colour.id === currentColorId && <Check className="size-4" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

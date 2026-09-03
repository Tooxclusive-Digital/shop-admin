"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, Plus, X } from "lucide-react";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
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
import { ColourFormDialog } from "./colour-form-dialog";

/**
 * Colour picker for the options builder.
 *
 * A searchable list rather than a wall of swatches: a palette of 55
 * colours rendered as a grid fills the form and makes finding three of
 * them slower than typing their names, which defeats the point. Here
 * the merchant types "bor", sees Bordeaux, hits enter.
 *
 * Selection is by colour id, not name — the id is what gets stored on
 * the option value, and it is what stops "Bordeaux" on one product
 * being a different red from "Bordeaux" on another.
 */
export function ColourSwatchGrid({
  selectedIds,
  onChange,
  disabled,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}) {
  const { data: colors, isLoading } = useColors();
  const [open, setOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const toggle = (id: string) => {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id],
    );
  };

  const selected = (colors ?? []).filter((c) => selectedIds.includes(c.id));

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground">Loading your colours…</p>
    );
  }

  return (
    <div className="space-y-2">
      {/* Chosen colours sit above the control, so the merchant sees what
          they have picked without opening the list again. */}
      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {selected.map((colour) => (
            <span
              key={colour.id}
              className="flex items-center gap-1.5 rounded-md border border-border bg-background py-1 pl-1.5 pr-1 text-sm"
            >
              <span
                aria-hidden
                style={{ backgroundColor: colour.hex }}
                className="size-4 shrink-0 rounded border border-border"
              />
              {colour.name}
              <button
                type="button"
                disabled={disabled}
                onClick={() => toggle(colour.id)}
                aria-label={`Remove ${colour.name}`}
                className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed"
              >
                <X className="size-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={open}
              disabled={disabled}
              className="flex-1 justify-between font-normal"
            >
              {selected.length
                ? `${selected.length} colour${selected.length === 1 ? "" : "s"} selected`
                : "Select colours…"}
              <ChevronsUpDown className="size-4 opacity-50" />
            </Button>
          </PopoverTrigger>

          {/* Pinned below the trigger. Radix flips to the top when space
              is tight, which in a long options form means the list can
              jump above the field mid-interaction; avoidCollisions turns
              that off so it always opens downward. */}
          <PopoverContent
            className="w-[--radix-popover-trigger-width] p-0"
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
                <CommandGroup>
                  {(colors ?? []).map((colour) => {
                    const isSelected = selectedIds.includes(colour.id);
                    return (
                      <CommandItem
                        key={colour.id}
                        // Searchable by name, not by the uuid value.
                        value={colour.name}
                        onSelect={() => toggle(colour.id)}
                        className="gap-2"
                      >
                        <span
                          aria-hidden
                          style={{ backgroundColor: colour.hex }}
                          className="size-4 shrink-0 rounded border border-border"
                        />
                        <span className="flex-1">{colour.name}</span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {colour.hex}
                        </span>
                        {isSelected && <Check className="size-4" />}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={disabled}
          onClick={() => setAddOpen(true)}
          aria-label="Add a new colour"
        >
          <Plus className="size-4" />
        </Button>
      </div>

      {!colors?.length && (
        <p className="text-xs text-muted-foreground">
          No colours yet — add one, or set up your palette in{" "}
          <Link href="/settings/colours" className="underline">
            Settings → Colours
          </Link>
          .
        </p>
      )}

      <ColourFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        // A colour created from here is one the merchant wants on this
        // product, so it comes back selected rather than making them
        // find it in the list.
        onCreated={(colorId) => {
          if (!selectedIds.includes(colorId)) {
            onChange([...selectedIds, colorId]);
          }
        }}
      />
    </div>
  );
}

"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, Loader2, Plus } from "lucide-react";

import { Button } from "@/shared/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover";
import { cn } from "@/lib/utils";

type Option = { id: string; name: string };

/**
 * A picker that can create what it cannot find.
 *
 * Used for both categories and suppliers, where the alternative — send
 * the merchant to a settings page to define one before they can record
 * what they spent — is exactly the friction that would make this slower
 * than a notebook.
 *
 * Creating is safe to call with an existing name: the backend reuses the
 * row rather than erroring, so there is no need to check first or to
 * disable the option while typing.
 */
export function CreateCombobox({
  options,
  value,
  onChange,
  onCreate,
  isCreating,
  placeholder,
  createLabel,
  emptyLabel,
  allowClear,
  className,
}: {
  options: Option[];
  value: string | null;
  onChange: (id: string | null) => void;
  onCreate: (name: string) => Promise<Option | undefined>;
  isCreating?: boolean;
  placeholder: string;
  createLabel: string;
  emptyLabel: string;
  allowClear?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const selected = options.find((o) => o.id === value) ?? null;
  const typed = search.trim();

  // Only offer to create when the typed name is not already there —
  // case-insensitively, matching the backend's uniqueness rule, so the
  // option never appears for something that would just be reused.
  const exists = options.some(
    (o) => o.name.trim().toLowerCase() === typed.toLowerCase(),
  );
  const canCreate = typed.length > 0 && !exists;

  const handleCreate = async () => {
    if (!canCreate || isCreating) return;
    const created = await onCreate(typed);
    if (created) {
      onChange(created.id);
      setSearch("");
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between font-normal", className)}
        >
          <span
            className={cn("truncate text-sm", !selected && "text-muted-foreground")}
          >
            {selected?.name ?? placeholder}
          </span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-(--radix-popover-trigger-width) p-0"
        align="start"
      >
        <Command
          // Filtering is done above via `typed`, and cmdk's own fuzzy
          // match would hide the create row for a near-match — the exact
          // case where a merchant most needs it.
          shouldFilter
        >
          <CommandInput
            placeholder={placeholder}
            value={search}
            onValueChange={setSearch}
            onKeyDown={(e) => {
              // Enter creates when nothing matches, so a merchant can
              // type a new name and carry on without reaching for the
              // mouse.
              if (e.key === "Enter" && canCreate && options.length === 0) {
                e.preventDefault();
                void handleCreate();
              }
            }}
          />

          <CommandList>
            <CommandEmpty className="p-2">
              {canCreate ? (
                <button
                  type="button"
                  onClick={handleCreate}
                  disabled={isCreating}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent disabled:opacity-60"
                >
                  {isCreating ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                  {createLabel} &ldquo;{typed}&rdquo;
                </button>
              ) : (
                <p className="px-2 py-1.5 text-sm text-muted-foreground">
                  {emptyLabel}
                </p>
              )}
            </CommandEmpty>

            <CommandGroup className="max-h-64 overflow-auto">
              {allowClear && selected ? (
                <CommandItem
                  value="__clear__"
                  onSelect={() => {
                    onChange(null);
                    setOpen(false);
                  }}
                  className="text-muted-foreground"
                >
                  Clear
                </CommandItem>
              ) : null}

              {options.map((option) => (
                <CommandItem
                  key={option.id}
                  value={option.name}
                  onSelect={() => {
                    onChange(option.id);
                    setSearch("");
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "size-4",
                      option.id === value ? "opacity-100" : "opacity-0",
                    )}
                  />
                  {option.name}
                </CommandItem>
              ))}

              {/* Also offered alongside results, not only when empty: a
                  merchant typing "Transport" with "Transport levy"
                  already on the list still needs the new one. */}
              {canCreate && options.length > 0 ? (
                <CommandItem
                  value={`__create__${typed}`}
                  onSelect={handleCreate}
                  className="text-primary"
                >
                  {isCreating ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                  {createLabel} &ldquo;{typed}&rdquo;
                </CommandItem>
              ) : null}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

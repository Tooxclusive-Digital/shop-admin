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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { cn } from "@/lib/utils";

type Option = { id: string; name: string };

/**
 * A picker with a separate button for adding one.
 *
 * The add sits beside the field rather than inside the results: a create
 * row that appears and disappears as you type is easy to trigger by
 * accident and easy to miss when you want it. A button is always in the
 * same place.
 *
 * Creating is safe to call with a name that already exists — the backend
 * reuses the row — so the dialog never has to check first.
 */
export function CreateCombobox({
  options,
  value,
  onChange,
  onCreate,
  isCreating,
  placeholder,
  addTitle,
  addDescription,
  addLabel,
  emptyLabel,
  allowClear,
}: {
  options: Option[];
  value: string | null;
  onChange: (id: string | null) => void;
  onCreate: (name: string) => Promise<Option | undefined>;
  isCreating?: boolean;
  placeholder: string;
  addTitle: string;
  addDescription: string;
  addLabel: string;
  emptyLabel: string;
  allowClear?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const selected = options.find((o) => o.id === value) ?? null;

  const handleCreate = async () => {
    const name = draft.trim();
    if (!name || isCreating) return;

    const created = await onCreate(name);
    if (created) {
      // Selected straight away: a merchant adding one here is adding it
      // *for* this expense, not for later.
      onChange(created.id);
      setDraft("");
      setAdding(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={open}
              className="min-w-0 flex-1 justify-between font-normal"
            >
              <span
                className={cn(
                  "truncate text-sm",
                  !selected && "text-muted-foreground",
                )}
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
            <Command>
              <CommandInput placeholder={placeholder} />
              <CommandList>
                <CommandEmpty className="px-3 py-4 text-sm text-muted-foreground">
                  {emptyLabel}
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
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        {/* Always in the same place, whatever the search matches. */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={addTitle}
          onClick={() => setAdding(true)}
          className="shrink-0"
        >
          <Plus className="size-4" />
        </Button>
      </div>

      <Dialog
        open={adding}
        onOpenChange={(next) => {
          if (!next) {
            setAdding(false);
            setDraft("");
          }
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader className="space-y-1">
            <DialogTitle>{addTitle}</DialogTitle>
            <DialogDescription>{addDescription}</DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="create-combobox-name">Name</Label>
            <Input
              id="create-combobox-name"
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleCreate();
                }
              }}
              placeholder={placeholder}
            />
          </div>

          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setAdding(false);
                setDraft("");
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleCreate}
              disabled={!draft.trim() || isCreating}
            >
              {isCreating ? <Loader2 className="size-4 animate-spin" /> : null}
              {addLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

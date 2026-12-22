"use client";

import * as React from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/ui/command";
import type { PaystackBank } from "../hooks/use-bank-accounts";

type Props = {
  banks: PaystackBank[];
  /** Selected bank code. */
  value: string | null;
  onChange: (bank: PaystackBank) => void;
  isLoading?: boolean;
  disabled?: boolean;
};

/**
 * Bank picker with search.
 *
 * A plain select is unusable here: Paystack returns 283 Nigerian banks, many
 * with near-identical names ("9jaPay Microfinance Bank" sits among dozens of
 * other microfinance banks), so scrolling to find one is slow and
 * error-prone. Filtering is done client-side because the whole list is
 * already loaded and cached for an hour.
 */
export function BankCombobox({
  banks,
  value,
  onChange,
  isLoading,
  disabled,
}: Props) {
  const [open, setOpen] = React.useState(false);

  const selected = React.useMemo(
    () => banks.find((b) => b.code === value) ?? null,
    [banks, value],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="h-10 w-full justify-between px-4 font-normal"
          disabled={disabled || isLoading}
        >
          <span
            className={cn(
              "truncate text-sm",
              !selected && "text-muted-foreground",
            )}
          >
            {isLoading
              ? "Loading banks…"
              : (selected?.name ?? "Select a bank")}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="min-w-(--radix-popover-trigger-width) w-full p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder="Search banks…" />
          <CommandList>
            <CommandEmpty>No banks found.</CommandEmpty>
            <CommandGroup className="max-h-72 overflow-auto">
              {banks.map((bank) => (
                // Keyed and valued on the name so Command's own filtering
                // matches what the merchant reads — searching a bank code
                // would find nothing useful.
                <CommandItem
                  key={`${bank.code}-${bank.name}`}
                  value={bank.name}
                  onSelect={() => {
                    onChange(bank);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      bank.code === value ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <span className="truncate text-sm">{bank.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

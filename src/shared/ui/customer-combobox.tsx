/* eslint-disable @typescript-eslint/no-explicit-any */
// features/quotes/components/customer-combobox.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/shared/ui/command";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAdminCustomersOnly } from "@/features/customers/hooks/use-admin-customers";
import type { AdminCustomerRow } from "@/features/customers/types/admin-customer.type";

type Props = {
  storeId: string | null;
  value: string; // customerId
  onChange: (customerId: string) => void;
  /** Fires with the full customer record on selection (null on clear) —
   * lets consumers autofill other fields (name/email) without a second
   * fetch, since the combobox already has the row in memory. */
  onSelectCustomer?: (customer: AdminCustomerRow | null) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Shows a "+" (with a tooltip) next to the search box that links out
   * to the full new-customer page (/customers/new) — this combobox
   * stays read/select-only, no inline create form here. Off by default
   * since most call sites don't want a way out of their own flow. */
  allowAddNew?: boolean;
  /** Replaces the full-width select button (e.g. with an icon button); the
   * search list opens from it the same way. */
  trigger?: React.ReactElement;
};

export function AdminCustomerCombobox({
  storeId,
  value,
  onChange,
  onSelectCustomer,
  placeholder = "Select a customer",
  disabled,
  allowAddNew = false,
  trigger,
}: Props) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");

  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const { data: rows = [], isLoading } = useAdminCustomersOnly(
    {
      storeId,
      search: search || undefined,
      limit: 30,
      offset: 0,
      includeInactive: false,
    },
    session,
    axios,
  );

  const options = React.useMemo(() => {
    return rows.map((c: any) => {
      const email = c.email ?? c.customerEmail ?? "";
      const firstName = c.firstName ?? "";
      const lastName = c.lastName ?? c.surname ?? "";
      const name =
        c.fullName ??
        c.name ??
        [firstName, lastName].filter(Boolean).join(" ") ??
        "";
      const label = name ? `${name}` : email || c.id;
      return { id: c.id, label };
    });
  }, [rows]);

  const selected = React.useMemo(
    () => options.find((o) => o.id === value),
    [options, value],
  );

  const popoverTrigger = (
    <PopoverTrigger asChild>
      {trigger ?? (
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          disabled={disabled}
        >
          <span className="truncate text-sm">
            {selected?.label ?? placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      )}
    </PopoverTrigger>
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {popoverTrigger}

      <PopoverContent
        className={
          trigger
            ? "w-(--radix-popover-trigger-width) min-w-72 p-0"
            : "min-w-(--radix-popover-trigger-width) w-full p-0"
        }
        align="start"
      >
        <Command>
          <div className="relative">
            <CommandInput
              placeholder="Search customers…"
              value={search}
              onValueChange={setSearch}
              className={allowAddNew ? "pr-9" : undefined}
            />
            {allowAddNew && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href="/customers/new"
                    className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Plus className="h-4 w-4" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent>Add new customer</TooltipContent>
              </Tooltip>
            )}
          </div>

          <CommandEmpty>
            {isLoading ? "Loading..." : "No customers found."}
          </CommandEmpty>

          <CommandGroup className="max-h-72 overflow-auto">
            {/* Clear selection */}
            <CommandItem
              value="__none__"
              onSelect={() => {
                onChange("");
                onSelectCustomer?.(null);
                setOpen(false);
              }}
            >
              <Check
                className={cn(
                  "mr-2 h-4 w-4",
                  value === "" ? "opacity-100" : "opacity-0",
                )}
              />
              <span className="truncate text-xs">No customer</span>
            </CommandItem>

            {options.map((opt: any) => (
              <CommandItem
                key={opt.id}
                value={opt.label}
                onSelect={() => {
                  onChange(opt.id);
                  onSelectCustomer?.(
                    rows.find((r: any) => r.id === opt.id) ?? null,
                  );
                  setOpen(false);
                }}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4",
                    value === opt.id ? "opacity-100" : "opacity-0",
                  )}
                />
                <span className="truncate text-sm">{opt.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
// features/quotes/components/customer-combobox.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import { Command as CommandPrimitive } from "cmdk";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Command, CommandEmpty, CommandItem } from "@/shared/ui/command";
import {
  Building2,
  Check,
  ChevronsUpDown,
  Mail,
  Plus,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAdminCustomersOnly } from "@/features/customers/hooks/use-admin-customers";
import type { AdminCustomerRow } from "@/features/customers/types/admin-customer.type";
import { customerName } from "@/features/customers/lib/customer-name";

type Props = {
  storeId: string | null;
  value: string; // customerId
  onChange: (customerId: string) => void;
  /** Fires with the full customer record on selection (null on clear) —
   * lets consumers autofill other fields (name/email) without a second
   * fetch, since the combobox already has the row in memory. */
  onSelectCustomer?: (customer: AdminCustomerRow | null) => void;
  /** The chosen customer's name, for when they aren't in the first page
   * of the list (one chosen before the list loaded, from a link). */
  selectedLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  /** Shows a "New Customer" link at the foot of the list that opens the
   * full new-customer page (/customers/new) in a new tab, so a half-filled
   * form here survives. The list refetches when this tab regains focus, so
   * the new customer is there on return. No inline create form here. */
  allowAddNew?: boolean;
  /** Replaces the full-width select button (e.g. with an icon button); the
   * search list opens from it the same way. */
  trigger?: React.ReactElement;
  /** Which edge of the trigger the list lines up with. "end" for a
   * trigger near the window's right edge: the list is wider than a
   * narrow trigger and never shifts to fit, so it opens leftwards. */
  align?: "start" | "end";
};

export function AdminCustomerCombobox({
  storeId,
  value,
  onChange,
  onSelectCustomer,
  selectedLabel,
  placeholder = "Select a customer",
  disabled,
  allowAddNew = false,
  trigger,
  align = "start",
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
      const email: string = c.email ?? c.customerEmail ?? "";
      // The name invoices and quotes print (see customerName).
      const name: string = customerName({ ...c, email }) || "Customer";
      const company: string = c.companyName?.trim() ?? "";
      return {
        id: c.id as string,
        label: name,
        email,
        // Only worth a second mention when it isn't the name itself.
        company:
          company && company.toLowerCase() !== name.toLowerCase()
            ? company
            : "",
        initial: name.charAt(0).toUpperCase(),
      };
    });
  }, [rows]);

  const selected = React.useMemo(
    () => options.find((o) => o.id === value),
    [options, value],
  );

  const choose = (id: string) => {
    onChange(id);
    onSelectCustomer?.(
      id ? (rows.find((r: any) => r.id === id) ?? null) : null,
    );
    setOpen(false);
  };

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
            {selected?.label ??
              (value ? selectedLabel : undefined) ??
              placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      )}
    </PopoverTrigger>
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {popoverTrigger}

      {/* Always below the trigger, never flipped above it; the list shrinks
          to the space left under it instead. */}
      <PopoverContent
        className="w-(--radix-popover-trigger-width) min-w-80 p-0"
        side="bottom"
        align={align}
        avoidCollisions={false}
      >
        {/* The list is already searched on the server (name, email, phone,
            company), so cmdk mustn't filter it again by label. */}
        <Command shouldFilter={false}>
          <div className="p-2">
            <div className="flex h-9 items-center gap-2 rounded-md border px-3 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <CommandPrimitive.Input
                placeholder="Search"
                value={search}
                onValueChange={setSearch}
                className="h-full w-full bg-transparent text-sm outline-hidden placeholder:text-muted-foreground"
              />
            </div>
          </div>

          <CommandPrimitive.List className="max-h-[max(8rem,min(20rem,calc(var(--radix-popover-content-available-height)_-_7rem)))] overflow-y-auto px-2 pb-2">
            <CommandEmpty>
              {isLoading ? "Loading…" : "No customers found."}
            </CommandEmpty>

            {options.map((opt) => (
              <CommandItem
                key={opt.id}
                value={opt.id}
                onSelect={() => choose(opt.id)}
                className="group gap-3 rounded-md px-2 py-2 data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground"
              >
                <span
                  aria-hidden
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium text-muted-foreground"
                >
                  {opt.initial}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {opt.label}
                  </span>
                  {(opt.email || opt.company) && (
                    <span className="mt-0.5 flex min-w-0 items-center gap-2 text-xs text-muted-foreground group-data-[selected=true]:text-primary-foreground/85">
                      {opt.email && (
                        <span className="flex min-w-0 items-center gap-1">
                          <Mail className="size-3.5 shrink-0 text-current" />
                          <span className="truncate">{opt.email}</span>
                        </span>
                      )}
                      {opt.email && opt.company && (
                        <span aria-hidden className="h-3 w-px bg-current/40" />
                      )}
                      {opt.company && (
                        <span className="flex min-w-0 items-center gap-1">
                          <Building2 className="size-3.5 shrink-0 text-current" />
                          <span className="truncate">{opt.company}</span>
                        </span>
                      )}
                    </span>
                  )}
                </span>

                <Check
                  className={cn(
                    "size-4 shrink-0 text-current",
                    value === opt.id ? "opacity-100" : "opacity-0",
                  )}
                />
              </CommandItem>
            ))}
          </CommandPrimitive.List>

          {(allowAddNew || value) && (
            <div className="flex items-center justify-between border-t px-3 py-2.5 text-sm">
              {allowAddNew ? (
                <Link
                  href="/customers/new"
                  target="_blank"
                  rel="noopener"
                  className="flex items-center gap-2 font-medium text-primary hover:underline"
                >
                  <span className="flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Plus className="size-3" strokeWidth={3} />
                  </span>
                  New Customer
                </Link>
              ) : (
                <span />
              )}
              {value && (
                <button
                  type="button"
                  onClick={() => choose("")}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Clear
                </button>
              )}
            </div>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}

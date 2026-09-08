"use client";

import type { UseFormReturn, FieldValues, Path } from "react-hook-form";

import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import {
  CountrySelect,
  StatesSelector,
  RegionsInput,
  hasStatesData,
  countryNameFromCode,
} from "@/shared/ui/country-state-select";

/**
 * The fields of an address, wherever one is being written.
 *
 * Shared by the create page and the customer's own address form. They had
 * the same fields in two different layouts, which is how a form ends up
 * collecting a company name in one place and not the other — the product
 * section drifted exactly that way before it was shared.
 *
 * The names are parameterised because the create page carries these
 * alongside the customer's own fields, where `phone` already means the
 * customer's number.
 */
export function AddressFields<T extends FieldValues>({
  form,
  phoneName,
  phonePlaceholder = "+234...",
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form: UseFormReturn<any>;
  /** The field holding this address's phone. */
  phoneName: Path<T>;
  phonePlaceholder?: string;
}) {
  const countryCode = form.watch("countryCode");

  return (
    <>
      <Field label="Label">
        <FormField
          control={form.control}
          name="label"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormControl>
                <Input placeholder="e.g. Home, Office" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Field>

      <Field label="Addressee">
        <FormField
          control={form.control}
          name="addressee"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormControl>
                <Input placeholder="e.g. Procurement Manager" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Field>

      <Field label="Company name">
        <FormField
          control={form.control}
          name="companyName"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormControl>
                <Input placeholder="e.g. Acme Corporation" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Field>

      <Field label="Street">
        <FormField
          control={form.control}
          name="line1"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormControl>
                <Input placeholder="Street address" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Field>

      <Field label="Apt, suite">
        <FormField
          control={form.control}
          name="line2"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormControl>
                <Input placeholder="Optional" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Field>

      <Field label="Country">
        <FormField
          control={form.control}
          name="countryCode"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <CountrySelect
                value={field.value || undefined}
                onChange={(code) => {
                  field.onChange(code ?? "");
                  form.setValue("country", countryNameFromCode(code) ?? "");
                  // A state picked from another country's list is
                  // meaningless once the country changes.
                  form.setValue("state", "");
                }}
              />
              <FormMessage />
            </FormItem>
          )}
        />
      </Field>

      <Field label="City">
        <FormField
          control={form.control}
          name="city"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Field>

      <Field label="State">
        <FormField
          control={form.control}
          name="state"
          render={({ field }) => (
            <FormItem className="space-y-1">
              {countryCode && hasStatesData(countryCode) ? (
                <StatesSelector
                  countryCode={countryCode}
                  value={field.value ? [field.value] : []}
                  onChange={(v) => field.onChange(v[0] ?? "")}
                  singleSelect
                />
              ) : (
                <RegionsInput
                  value={field.value ? [field.value] : []}
                  onChange={(v) => field.onChange(v[0] ?? "")}
                  singleSelect
                  placeholder="e.g. Lagos"
                />
              )}
              <FormMessage />
            </FormItem>
          )}
        />
      </Field>

      <Field label="Postal code">
        <FormField
          control={form.control}
          name="postalCode"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormControl>
                <Input placeholder="Optional" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Field>

      <Field label="Phone">
        <FormField
          control={form.control}
          name={phoneName}
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormControl>
                <Input placeholder={phonePlaceholder} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Field>

      <Field label="Use for">
        <div className="flex flex-wrap items-center gap-6 pt-2">
          <FormField
            control={form.control}
            name="isDefaultBilling"
            render={({ field }) => (
              <FormItem className="flex items-center gap-2 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={!!field.value}
                    onCheckedChange={(v) => field.onChange(!!v)}
                  />
                </FormControl>
                <FormLabel className="text-sm font-normal">Billing</FormLabel>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="isDefaultShipping"
            render={({ field }) => (
              <FormItem className="flex items-center gap-2 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={!!field.value}
                    onCheckedChange={(v) => field.onChange(!!v)}
                  />
                </FormControl>
                <FormLabel className="text-sm font-normal">Shipping</FormLabel>
              </FormItem>
            )}
          />
        </div>
      </Field>
    </>
  );
}

/** A labelled row: label left, control right. */
export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-start sm:gap-4">
      <span className="text-sm font-medium text-muted-foreground sm:pt-2.5">
        {label}
      </span>
      <div className="min-w-0 sm:max-w-md">{children}</div>
    </div>
  );
}

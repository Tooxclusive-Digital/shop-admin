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
 * Shared by the create page and the customer's own address form, which
 * had the same fields in two different layouts — that is how one of them
 * ends up collecting a company name the other does not. This is the
 * layout the edit form already used.
 *
 * The phone field's name is a parameter: on the create page these sit
 * beside the customer's own fields, where `phone` already means the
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
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <FormField
          control={form.control}
          name="label"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Label</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Home, Office" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name={phoneName}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone</FormLabel>
              <FormControl>
                <Input placeholder={phonePlaceholder} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <FormField
          control={form.control}
          name="addressee"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Attention (contact person)</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Procurement Manager" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="companyName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Company name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Acme Corporation" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <FormField
          control={form.control}
          name="firstName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>First name</FormLabel>
              <FormControl>
                <Input placeholder="Jane" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="lastName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Last name</FormLabel>
              <FormControl>
                <Input placeholder="Doe" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name="line1"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Address line 1 *</FormLabel>
            <FormControl>
              <Input placeholder="123 Street" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="line2"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Address line 2</FormLabel>
            <FormControl>
              <Input placeholder="Apt, suite, etc." {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <FormField
          control={form.control}
          name="countryCode"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Country</FormLabel>
              <CountrySelect
                value={field.value || undefined}
                onChange={(code) => {
                  field.onChange(code ?? "");
                  form.setValue("country", countryNameFromCode(code) ?? "");
                  // Switching country invalidates any previously
                  // picked state from a different country's list.
                  form.setValue("state", "");
                }}
              />
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="postalCode"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Postal code</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <FormField
          control={form.control}
          name="city"
          render={({ field }) => (
            <FormItem>
              <FormLabel>City</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="state"
          render={({ field }) => {
            const countryCode = form.watch("countryCode");
            return (
              <FormItem>
                <FormLabel>State</FormLabel>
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
            );
          }}
        />
      </div>

      <div className="flex items-center gap-6 pt-2">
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
              <FormLabel className="text-sm font-normal">
                Default shipping
              </FormLabel>
            </FormItem>
          )}
        />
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
              <FormLabel className="text-sm font-normal">
                Default billing
              </FormLabel>
            </FormItem>
          )}
        />
      </div>
    </>
  );
}

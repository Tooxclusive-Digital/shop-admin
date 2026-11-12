"use client";

import type { UseFormReturn, FieldValues, Path } from "react-hook-form";

import { cn } from "@/lib/utils";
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
import { Field, ROW, ROW_CONTROL, ROW_LABEL } from "./field-row";

/**
 * The fields of an address, wherever one is being written.
 *
 * Shared by the create page and the customer's own address form. Laid out
 * like the customer's details (labels on the left), in the order Zoho uses:
 * who it is for, then where.
 *
 * An address is where, plus who it is for (Attention). The customer's name,
 * company and contact person live on the customer, so they are not asked
 * for again here; the address columns for them stay for storefront
 * delivery addresses.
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
  // A form row: label left (linked to its input), control right, as on the
  // customer's details above, so the two read as one form.
  const row = (
    label: React.ReactNode,
    control: React.ReactNode,
    labelProps?: { srOnly?: boolean },
  ) => (
    <FormItem className={cn(ROW, "space-y-0")}>
      <FormLabel
        className={cn(
          ROW_LABEL,
          "mt-0 mb-0",
          labelProps?.srOnly && "sm:text-transparent sm:select-none",
        )}
      >
        {label}
      </FormLabel>
      <div className={cn(ROW_CONTROL, "space-y-1")}>
        {control}
        <FormMessage />
      </div>
    </FormItem>
  );

  return (
    <div className="space-y-4">
      <FormField
        control={form.control}
        name="addressee"
        render={({ field }) =>
          row(
            "Attention",
            <FormControl>
              <Input placeholder="e.g. Procurement Manager" {...field} />
            </FormControl>,
          )
        }
      />

      <FormField
        control={form.control}
        name="countryCode"
        render={({ field }) =>
          row(
            "Country",
            // Same height as the inputs (h-10 md:h-12).
            <CountrySelect
              className="h-10 md:h-12"
              value={field.value || undefined}
              onChange={(code) => {
                field.onChange(code ?? "");
                form.setValue("country", countryNameFromCode(code) ?? "");
                // Switching country invalidates any previously
                // picked state from a different country's list.
                form.setValue("state", "");
              }}
            />,
          )
        }
      />

      <FormField
        control={form.control}
        name="line1"
        render={({ field }) =>
          row(
            "Address *",
            <FormControl>
              <Input placeholder="Street 1" {...field} />
            </FormControl>,
          )
        }
      />
      {/* Street 2 continues the address above: on a wide screen its label
          is transparent (still read out), and it shows on a phone. */}
      <FormField
        control={form.control}
        name="line2"
        render={({ field }) =>
          row(
            "Address line 2",
            <FormControl>
              <Input placeholder="Apt, suite, etc." {...field} />
            </FormControl>,
            { srOnly: true },
          )
        }
      />

      {/* Short fields in pairs, as Contact person pairs first and last
          name: half the rows, and each pair is read together anyway. */}
      <Field label="City / State">
        <div className="grid grid-cols-2 gap-2">
          <FormField
            control={form.control}
            name="city"
            render={({ field }) => (
              <FormItem className="space-y-1">
                <FormLabel className="sr-only">City</FormLabel>
                <FormControl>
                  <Input placeholder="City" {...field} />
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
                <FormItem className="min-w-0 space-y-1">
                  <FormLabel className="sr-only">State</FormLabel>
                  {countryCode && hasStatesData(countryCode) ? (
                    <StatesSelector
                      className="h-10 md:h-12"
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
      </Field>

      <Field label="Postal code / Phone">
        <div className="grid grid-cols-2 gap-2">
          <FormField
            control={form.control}
            name="postalCode"
            render={({ field }) => (
              <FormItem className="space-y-1">
                <FormLabel className="sr-only">Postal code</FormLabel>
                <FormControl>
                  <Input placeholder="Postal code" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name={phoneName}
            render={({ field }) => (
              <FormItem className="space-y-1">
                <FormLabel className="sr-only">Phone</FormLabel>
                <FormControl>
                  <Input placeholder={phonePlaceholder} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </Field>

      <FormField
        control={form.control}
        name="label"
        render={({ field }) =>
          row(
            "Label",
            <FormControl>
              <Input placeholder="e.g. Head office, Warehouse" {...field} />
            </FormControl>,
          )
        }
      />

      <Field label="Default for">
        {/* As the Preferences row on the customer's details. */}
        <div className="flex flex-wrap items-center gap-6 pt-2">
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
        </div>
      </Field>
    </div>
  );
}

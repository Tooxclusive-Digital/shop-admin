"use client";

import type { UseFormReturn } from "react-hook-form";

import { Input } from "@/shared/ui/input";
import {
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormControl,
} from "@/shared/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  CountrySelect,
  StatesSelector,
  RegionsInput,
  hasStatesData,
  countryNameFromCode,
} from "@/shared/ui/country-state-select";

import type { InventoryLocationFormValues } from "../schema/inventory-locations.schema";

/**
 * The location form's fields, without a form element or submit.
 *
 * Extracted so the create/edit page and anything else that needs these
 * fields share one definition — previously they lived inside a modal, which
 * made the page version a copy that would drift.
 */
export function InventoryLocationFields({
  form,
}: {
  form: UseFormReturn<InventoryLocationFormValues>;
}) {
  return (

        <div className="space-y-4">
          {/* Name */}
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Name</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Main Warehouse"
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-4 items-start">
            {/* Code (auto, disabled) */}
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Code</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="MAIN-WAREHOUSE"
                      {...field}
                      value={field.value ?? ""}
                      disabled
                    />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    Auto-generated from the location name.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Type */}
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Type</FormLabel>
                  {/* Keyed on the value so a form.reset() (loading an
                      existing location) remounts the Select rather than
                      leaving Radix on its mount-time value — reconciling in
                      place fired onValueChange with "" and wrote that back
                      into the form, so an edit failed validation with
                      "expected one of warehouse|retail". */}
                  <Select
                    key={field.value}
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="h-14 px-3 w-full">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="warehouse">Warehouse</SelectItem>
                      <SelectItem value="retail">Retail</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Address */}
          <FormField
            control={form.control}
            name="addressLine1"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Address line 1</FormLabel>
                <FormControl>
                  <Input
                    placeholder="123 Industrial Way"
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="addressLine2"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Address line 2</FormLabel>
                <FormControl>
                  <Input placeholder="Suite 4B" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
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
                      form.setValue("region", "");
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
                    <Input placeholder="100001" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>City</FormLabel>
                  <FormControl>
                    <Input placeholder="Lagos" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="region"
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

          {/* Active */}
          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex items-center space-x-2">
                <FormControl>
                  <input
                    type="checkbox"
                    checked={!!field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                  />
                </FormControl>
                <FormLabel className="font-normal">
                  Location is active
                </FormLabel>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Online orders */}
          <FormField
            control={form.control}
            name="fulfillsOnlineOrders"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center space-x-2">
                  <FormControl>
                    <input
                      type="checkbox"
                      checked={!!field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                    />
                  </FormControl>
                  <FormLabel className="font-normal">
                    Fulfill online orders from this location
                  </FormLabel>
                </div>
                <p className="text-xs text-muted-foreground">
                  An online order ships from a location in the customer&apos;s
                  state that has everything in it, otherwise from your
                  warehouse. Set the state above so orders can be matched.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
  );
}

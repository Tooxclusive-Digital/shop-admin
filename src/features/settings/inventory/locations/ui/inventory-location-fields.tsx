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
  SettingsGroup,
  SettingsHint,
  SwitchRow,
  SwitchRows,
} from "@/shared/ui/settings-group";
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
    <>
      <SettingsGroup
        title="The location"
        description="A warehouse for storage, or a shop customers visit."
      >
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
                  <SelectTrigger size="default" className="w-full">
                    <SelectValue placeholder="Choose" />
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
              <SettingsHint>Made from the name for you.</SettingsHint>
              <FormMessage />
            </FormItem>
          )}
        />
      </SettingsGroup>

      <SettingsGroup
        title="Address"
        description="Orders are matched to a location by its state."
      >
        <FormField
          control={form.control}
          name="addressLine1"
          render={({ field }) => (
            <FormItem className="col-span-full">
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
            <FormItem className="col-span-full">
              <FormLabel>Address line 2</FormLabel>
              <FormControl>
                <Input placeholder="Suite 4B" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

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
      </SettingsGroup>

      <SettingsGroup
        title="How it's used"
        description="Whether it's open, and whether online orders leave from it."
      >
        <SwitchRows>
          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <SwitchRow
                label="Location is active"
                checked={!!field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
          <FormField
            control={form.control}
            name="fulfillsOnlineOrders"
            render={({ field }) => (
              <SwitchRow
                label="Send online orders from here"
                description="An online order ships from a location in the customer's state that has everything in it, otherwise from your warehouse. Set the state above so orders can be matched."
                checked={!!field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </SwitchRows>
      </SettingsGroup>
    </>
  );
}

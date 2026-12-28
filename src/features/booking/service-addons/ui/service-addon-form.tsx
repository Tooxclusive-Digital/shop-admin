"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Switch } from "@/shared/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";

import { z } from "zod";
import { ServiceAddonFormSchema } from "../schema/service-addon.schema";
import {
  useCreateServiceAddon,
  useUpdateServiceAddon,
} from "../hooks/use-service-addons";
import type { ServiceAddon } from "../types/service-addon.type";
import { useStores } from "@/features/settings/stores/core/hooks/use-stores";

type ServiceAddonFormInput = z.input<typeof ServiceAddonFormSchema>;
type ServiceAddonFormOutput = z.output<typeof ServiceAddonFormSchema>;

const NONE = "__none__";
const LIST_HREF = "/bookings/services?tab=addons";

/** Submitted from the page header, the way the service form is. */
export const SERVICE_ADDON_FORM_ID = "service-addon-form";

type Props = {
  addon: ServiceAddon | null; // null = create mode
  storeId: string;
  /** Other addons in this store, for the "requires another add-on" picker. */
  otherAddons: ServiceAddon[];
  onSubmittingChange?: (isSubmitting: boolean) => void;
};

/**
 * An add-on's fields, on a page rather than in a slide-over.
 *
 * Eight fields with conditional sections is an edit screen, not a glance:
 * it deserves a URL that can be linked to and reloaded, and cannot be
 * lost to a stray click on a backdrop.
 */
export function ServiceAddonForm({
  addon,
  storeId,
  otherAddons,
  onSubmittingChange,
}: Props) {
  const router = useRouter();
  const mode = addon ? "edit" : "create";
  const createAddon = useCreateServiceAddon();
  const updateAddon = useUpdateServiceAddon(addon?.id ?? "");
  const { stores } = useStores();
  const activeStore = stores.find((s) => s.id === storeId);
  const storeDefaultCurrency = activeStore?.defaultCurrency ?? "USD";

  const form = useForm<ServiceAddonFormInput, unknown, ServiceAddonFormOutput>({
    resolver: zodResolver(ServiceAddonFormSchema),
    values: {
      name: addon?.name ?? "",
      description: addon?.description ?? "",
      price: addon ? addon.priceMinor / 100 : 0,
      sortOrder: addon?.sortOrder ?? 0,
      isActive: addon?.isActive ?? true,
      requiresText: addon?.requiresText ?? false,
      responseType: addon?.responseType ?? "text",
      textLabel: addon?.textLabel ?? "",
      requiresAddonId: addon?.requiresAddonId ?? NONE,
    },
  });

  const isSubmitting = form.formState.isSubmitting;
  const requiresText = form.watch("requiresText");

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  const saved = useDone();
  const submit = form.handleSubmit(async (values) => {
    const { price, requiresAddonId, ...rest } = values;
    const payload = {
      ...rest,
      priceMinor: Math.round(price * 100),
      requiresAddonId: requiresAddonId === NONE ? undefined : requiresAddonId,
    };

    const done = await (mode === "create"
      ? createAddon({ storeId, ...payload })
      : updateAddon(payload));
    if (done) saved.leave(() => router.push(LIST_HREF));
  });

  return (
    <Form {...form}>
      <form
        id={SERVICE_ADDON_FORM_ID}
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Home service charge"
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Price ({addon?.currency ?? storeDefaultCurrency})
                  </FormLabel>
                  <FormControl>
                    <Input
                      name={field.name}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      value={(field.value as number | undefined) ?? ""}
                      type="number"
                      min={0}
                      step="0.01"
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description (optional)</FormLabel>
                <FormControl>
                  <Textarea {...field} rows={3} disabled={isSubmitting} />
                </FormControl>
                <FormDescription>
                  Shown to the guest next to this add-on when booking.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="requiresText"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <FormLabel>Ask guest for extra info when selected</FormLabel>
                  <p className="text-xs text-muted-foreground">
                    e.g. an address for a travel or home-service fee.
                  </p>
                </div>
                <FormControl>
                  <Switch
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {requiresText && (
            <FormField
              control={form.control}
              name="responseType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>What are you asking for?</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="address">
                        The client&apos;s address
                      </SelectItem>
                      <SelectItem value="notes">Notes or requests</SelectItem>
                      <SelectItem value="text">Something else</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Choosing an address marks the booking as taking place at the
                    client&apos;s place, and puts it on their calendar invite
                    instead of yours.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {requiresText && (
            <FormField
              control={form.control}
              name="textLabel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Prompt shown to the guest</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="What's your address?"
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {otherAddons.length > 0 && (
            <FormField
              control={form.control}
              name="requiresAddonId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Requires another add-on (optional)</FormLabel>
                  <Select
                    value={field.value ?? NONE}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NONE}>None</SelectItem>
                      {otherAddons.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Guests can only select this add-on if the one above is also
                    selected.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <FormLabel>Active</FormLabel>
                  <p className="text-xs text-muted-foreground">
                    Off hides this add-on from the storefront booking form.
                  </p>
                </div>
                <FormControl>
                  <Switch
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </form>

      {/* Pinned rather than at the end of the scroll: a merchant who
          changes the first field should not travel to the bottom to
          commit it. */}
      <FormActionBar>
        <Button
          type="submit"
          form={SERVICE_ADDON_FORM_ID}
          isLoading={isSubmitting}
          busyLabel={mode === "create" ? "Creating" : "Saving"}
          doneLabel={mode === "create" ? "Created" : "Saved"}
          isDone={saved.isDone}
        >
          {mode === "create" ? "Create add-on" : "Save changes"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={() => router.push(LIST_HREF)}
        >
          Cancel
        </Button>
      </FormActionBar>
    </Form>
  );
}

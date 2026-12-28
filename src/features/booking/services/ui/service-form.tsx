"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Switch } from "@/shared/ui/switch";
import { TiptapEditor } from "@/shared/ui/tiptap-editor";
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
import { useSession } from "next-auth/react";
import { ServiceFormSchema } from "../schema/service.schema";
import { useCreateService, useUpdateService } from "../hooks/use-services";
import type { Service } from "../types/service.type";
import { currencySymbol } from "../config/currency-options";
import { useServiceCategories } from "@/features/booking/service-categories/hooks/use-service-categories";
import { useStores } from "@/features/settings/stores/core/hooks/use-stores";
import { ServicePhotosUpload } from "./service-photos-upload";
import type { MediaRow } from "../hooks/use-media-row-upload";

type ServiceFormInput = z.input<typeof ServiceFormSchema>;
type ServiceFormOutput = z.output<typeof ServiceFormSchema>;

type Props = {
  service: Service | null; // null = create mode
  storeId: string;
  // Submit/cancel controls live in the page header, not this form — this
  // lets the header's submit button reflect in-flight state.
  onSubmittingChange?: (isSubmitting: boolean) => void;
};

const PRICING_TYPES: {
  value: ServiceFormInput["pricingType"];
  label: string;
}[] = [
  { value: "flat", label: "Flat price" },
  { value: "perPerson", label: "Per person" },
  { value: "fromPrice", label: "From (starting price)" },
  { value: "custom", label: "Custom / Enquire" },
];

export const SERVICE_FORM_ID = "service-form";

export function ServiceForm({ service, storeId, onSubmittingChange }: Props) {
  const router = useRouter();
  const { data: session } = useSession();
  const mode = service ? "edit" : "create";
  const createService = useCreateService();
  const updateService = useUpdateService(service?.id ?? "");
  const { categories } = useServiceCategories(session, storeId);
  const { stores } = useStores();
  const activeStore = stores.find((s) => s.id === storeId);
  const storeDefaultCurrency = activeStore?.defaultCurrency ?? "USD";

  const form = useForm<ServiceFormInput, unknown, ServiceFormOutput>({
    resolver: zodResolver(ServiceFormSchema),
    values: {
      categoryId: service?.categoryId ?? undefined,
      name: service?.name ?? "",
      slug: service?.slug ?? "",
      description: service?.description ?? "",
      featuresHtml: service?.featuresHtml ?? "",
      pricingType: service?.pricingType ?? "flat",
      price:
        service?.priceMinor !== null && service?.priceMinor !== undefined
          ? service.priceMinor / 100
          : undefined,
      priceSuffix: service?.priceSuffix ?? "",
      depositPercent: service?.depositPercent ?? undefined,
      durationMinutes: service?.durationMinutes ?? 60,
      bufferBeforeMinutes: service?.bufferBeforeMinutes ?? 0,
      bufferAfterMinutes: service?.bufferAfterMinutes ?? 0,
      minLeadTimeHours: service?.minLeadTimeHours ?? 24,
      maxAdvanceDays: service?.maxAdvanceDays ?? 180,
      maxPartySize: service?.maxPartySize ?? 1,
      imageId: service?.imageId ?? undefined,
      sortOrder: service?.sortOrder ?? 0,
      isActive: service?.isActive ?? true,
      isBookableOnline: service?.isBookableOnline ?? true,
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);
  const pricingType = form.watch("pricingType");
  const currency = service?.currency ?? storeDefaultCurrency;
  // Every photo in order, the cover first, with URLs for the previews.
  // Sent as imageIds; a service from before photos had only its cover.
  const [photos, setPhotos] = useState<MediaRow[]>(() =>
    service?.images?.length
      ? service.images.map(({ id, url }) => ({ id, url }))
      : service?.imageId && service.imageUrl
        ? [{ id: service.imageId, url: service.imageUrl }]
        : [],
  );

  const saved = useDone();
  const submit = form.handleSubmit(async (values) => {
    const { price, ...rest } = values;
    // imageIds wins over the form's old imageId field on the backend.
    const imageIds = photos.map((p) => p.id);
    const priceMinor =
      rest.pricingType === "custom" || price === undefined
        ? undefined
        : Math.round(price * 100);

    const done = await (mode === "create"
      ? createService({ storeId, ...rest, priceMinor, imageIds })
      : updateService({ ...rest, priceMinor, imageIds }));
    if (done) saved.leave(() => router.push("/bookings/services"));
  });

  return (
    <Form {...form}>
      <form
        id={SERVICE_FORM_ID}
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="space-y-6"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Main column */}
          <div className="space-y-6 lg:col-span-7">
            <div className="space-y-4 rounded-lg border p-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Bridal Trial"
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category (optional)</FormLabel>
                    <Select
                      value={field.value ?? "none"}
                      onValueChange={(v) =>
                        field.onChange(v === "none" ? undefined : v)
                      }
                    >
                      <FormControl>
                        <SelectTrigger disabled={isSubmitting}>
                          <SelectValue placeholder="No category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">No category</SelectItem>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (optional)</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={3} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="featuresHtml"
              render={({ field }) => (
                <FormItem className="rounded-lg border p-4">
                  <FormLabel>Features</FormLabel>
                  <p className="text-xs text-muted-foreground pb-1">
                    Shown on this service&apos;s storefront card — e.g. a bullet
                    list of what&apos;s included.
                  </p>
                  <FormControl>
                    <TiptapEditor
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      placeholder="60 min consultation&#10;Free touch-up kit&#10;..."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2 rounded-lg border p-4">
              <FormLabel>Photos</FormLabel>
              <ServicePhotosUpload photos={photos} onChange={setPhotos} />
            </div>
          </div>

          {/* Sidebar column */}
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-4 rounded-lg border p-4">
              <h3 className="text-sm font-medium">Pricing</h3>

              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="pricingType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pricing type</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger disabled={isSubmitting}>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {PRICING_TYPES.map((p) => (
                            <SelectItem key={p.value} value={p.value}>
                              {p.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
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
                        Price{" "}
                        {pricingType === "custom"
                          ? "(unused)"
                          : `(${currencySymbol(currency)})`}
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
                          placeholder="90.00"
                          disabled={isSubmitting || pricingType === "custom"}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <FormItem>
                  <FormLabel>Currency</FormLabel>
                  <Input value={currency} disabled />
                  <p className="text-xs text-muted-foreground">
                    Set from the store&apos;s currency in Settings.
                  </p>
                </FormItem>

                <FormField
                  control={form.control}
                  name="priceSuffix"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price suffix (optional)</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="/Onwards"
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
                name="depositPercent"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Deposit required (%) — optional</FormLabel>
                    <FormControl>
                      <Input
                        name={field.name}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        ref={field.ref}
                        value={(field.value as number | undefined) ?? ""}
                        type="number"
                        min={0}
                        max={100}
                        placeholder="e.g. 20"
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-4 rounded-lg border p-4">
              <div>
                <h3 className="text-sm font-medium">Duration &amp; buffers</h3>
                <FormDescription>
                  Duration is how long the appointment itself takes, shown to
                  customers when they book. Buffers are extra time blocked on
                  your calendar before and/or after — for setup, cleanup, or
                  travel — that customers don&apos;t see or pay for. They just
                  stop back-to-back bookings from being scheduled too tightly.
                </FormDescription>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <FormField
                  control={form.control}
                  name="durationMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duration (min)</FormLabel>
                      <FormControl>
                        <Input
                          name={field.name}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          ref={field.ref}
                          value={(field.value as number | undefined) ?? ""}
                          type="number"
                          min={1}
                          disabled={isSubmitting}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="bufferBeforeMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Before (min)</FormLabel>
                      <FormControl>
                        <Input
                          name={field.name}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          ref={field.ref}
                          value={(field.value as number | undefined) ?? ""}
                          type="number"
                          min={0}
                          disabled={isSubmitting}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="bufferAfterMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>After (min)</FormLabel>
                      <FormControl>
                        <Input
                          name={field.name}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          ref={field.ref}
                          value={(field.value as number | undefined) ?? ""}
                          type="number"
                          min={0}
                          disabled={isSubmitting}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="space-y-4 rounded-lg border p-4">
              <h3 className="text-sm font-medium">Booking rules</h3>

              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="minLeadTimeHours"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Min lead time (hrs)</FormLabel>
                      <FormControl>
                        <Input
                          name={field.name}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          ref={field.ref}
                          value={(field.value as number | undefined) ?? ""}
                          type="number"
                          min={0}
                          disabled={isSubmitting}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="maxAdvanceDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max advance (days)</FormLabel>
                      <FormControl>
                        <Input
                          name={field.name}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          ref={field.ref}
                          value={(field.value as number | undefined) ?? ""}
                          type="number"
                          min={1}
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
                name="maxPartySize"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Max party size</FormLabel>
                    <FormControl>
                      <Input
                        name={field.name}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        ref={field.ref}
                        value={(field.value as number | undefined) ?? ""}
                        type="number"
                        min={1}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-3">
              <FormField
                control={form.control}
                name="isBookableOnline"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <FormLabel>Bookable online</FormLabel>
                      <p className="text-xs text-muted-foreground">
                        Off = shows as &quot;Enquire Now&quot; only, no live
                        calendar.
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

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <FormLabel>Active</FormLabel>
                      <p className="text-xs text-muted-foreground">
                        Off hides this service from the storefront entirely.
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
          </div>
        </div>
      </form>

      {/* Pinned rather than at the end of the scroll: a merchant who
          changes the first field should not travel to the bottom to
          commit it. */}
      <FormActionBar>
        <Button
          type="submit"
          form={SERVICE_FORM_ID}
          isLoading={isSubmitting}
          busyLabel={mode === "create" ? "Creating" : "Saving"}
          doneLabel={mode === "create" ? "Created" : "Saved"}
          isDone={saved.isDone}
        >
          {mode === "create" ? "Create service" : "Save changes"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={() => router.push("/bookings/services")}
        >
          Cancel
        </Button>
      </FormActionBar>
    </Form>
  );
}

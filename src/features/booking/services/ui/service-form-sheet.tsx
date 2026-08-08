"use client";

import { FormSheet } from "@/shared/ui/form-sheet";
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
import { SERVICE_CURRENCY_OPTIONS, currencySymbol } from "../config/currency-options";
import { useServiceCategories } from "@/features/booking/service-categories/hooks/use-service-categories";

type ServiceFormInput = z.input<typeof ServiceFormSchema>;
type ServiceFormOutput = z.output<typeof ServiceFormSchema>;

type Props = {
  open: boolean;
  onClose: () => void;
  service: Service | null; // null = create mode
  storeId: string;
};

const PRICING_TYPES: { value: ServiceFormInput["pricingType"]; label: string }[] = [
  { value: "flat", label: "Flat price" },
  { value: "perPerson", label: "Per person" },
  { value: "fromPrice", label: "From (starting price)" },
  { value: "custom", label: "Custom / Enquire" },
];

export function ServiceFormSheet({ open, onClose, service, storeId }: Props) {
  const { data: session } = useSession();
  const mode = service ? "edit" : "create";
  const createService = useCreateService();
  const updateService = useUpdateService(service?.id ?? "");
  const { categories } = useServiceCategories(session, storeId);

  const form = useForm<ServiceFormInput, unknown, ServiceFormOutput>({
    resolver: zodResolver(ServiceFormSchema),
    values: {
      categoryId: service?.categoryId ?? undefined,
      name: service?.name ?? "",
      slug: service?.slug ?? "",
      description: service?.description ?? "",
      features: service?.features ?? [],
      pricingType: service?.pricingType ?? "flat",
      price:
        service?.priceMinor !== null && service?.priceMinor !== undefined
          ? service.priceMinor / 100
          : undefined,
      currency: (service?.currency as ServiceFormOutput["currency"]) ?? "GBP",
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
  const pricingType = form.watch("pricingType");
  const currency = form.watch("currency");

  const submit = form.handleSubmit(async (values) => {
    const featuresText = (values.features ?? []).filter(
      (f: string) => f.trim().length,
    );

    const { price, ...rest } = values;
    const priceMinor =
      rest.pricingType === "custom" || price === undefined
        ? undefined
        : Math.round(price * 100);

    if (mode === "create") {
      await createService({
        storeId,
        ...rest,
        priceMinor,
        features: featuresText,
      });
    } else {
      await updateService({ ...rest, priceMinor, features: featuresText });
    }

    onClose();
  });

  return (
    <FormSheet
      open={open}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      mode={mode}
      title={mode === "create" ? "New service" : "Edit service"}
      description="Services customers can book directly from your storefront."
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      isSubmitting={isSubmitting}
      submitLabel={mode === "create" ? "Create" : "Save"}
    >
      <Form {...form}>
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Bridal Trial" disabled={isSubmitting} />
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
                  onValueChange={(v) => field.onChange(v === "none" ? undefined : v)}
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

          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="pricingType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pricing type</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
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
                    Price {pricingType === "custom" ? "(unused)" : `(${currencySymbol(currency)})`}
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
            <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Currency</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger disabled={isSubmitting}>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {SERVICE_CURRENCY_OPTIONS.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.symbol} {c.label} ({c.value})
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
              name="priceSuffix"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Price suffix (optional)</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="/Onwards" disabled={isSubmitting} />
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
                  <FormLabel>Buffer before (min)</FormLabel>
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
                  <FormLabel>Buffer after (min)</FormLabel>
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

          <div className="grid grid-cols-3 gap-3">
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

          <FormField
            control={form.control}
            name="isBookableOnline"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <FormLabel>Bookable online</FormLabel>
                  <p className="text-xs text-muted-foreground">
                    Off = shows as &quot;Enquire Now&quot; only, no live calendar.
                  </p>
                </div>
                <FormControl>
                  <Switch checked={!!field.value} onCheckedChange={field.onChange} />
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
                  <Switch checked={!!field.value} onCheckedChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </Form>
    </FormSheet>
  );
}

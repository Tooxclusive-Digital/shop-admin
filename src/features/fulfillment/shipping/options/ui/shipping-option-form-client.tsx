"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import { Plus, Truck, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { extractErrorMessage } from "@/shared/utils/error-handler";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { EmptyState } from "@/shared/ui/empty-state";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import FormError from "@/shared/ui/form-error";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import {
  SETTINGS_WIDTH,
  SettingsGroup,
  SettingsHint,
  SwitchRow,
} from "@/shared/ui/settings-group";
import { useShippingPermissions } from "@/features/fulfillment/hooks/use-shipping-permissions";
import { SHIPPING_HREF } from "@/features/fulfillment/shipping-tabs";

import {
  useCreateShippingOption,
  useGetShippingOptions,
  useUpdateShippingOption,
} from "../hooks/use-shipping-options";
import {
  EMPTY_BAND,
  emptyValues,
  MAX_WEIGHT_BANDS,
  ShippingOptionSchema,
  type ShippingOptionValues,
  toFormValues,
  toShippingOptionInput,
} from "../schema/shipping-option.schema";
import { homeCountryFromCurrency, RegionPicker } from "./region-picker";

const PRICING_CHOICES = [
  {
    value: "flat",
    title: "Flat fee",
    description: "Same fee for every order",
  },
  {
    value: "weight",
    title: "By weight",
    description: "Heavier orders cost more",
  },
] as const;

/** One weight band: its limit, its fee and a remove button. */
const BAND_GRID = "grid grid-cols-[1fr_1fr_2.5rem] items-start gap-2";

export function ShippingOptionFormClient({ optionId }: { optionId?: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId, activeStoreCurrency } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canCreate, canUpdate } = useShippingPermissions(permissions);

  const isEdit = !!optionId;

  // The list rather than one option: a store has a handful, and it's
  // already loaded by the page the merchant came from.
  const { data: options = [], isPending } = useGetShippingOptions(
    session,
    axios,
    activeStoreId,
  );
  const existing = isEdit ? options.find((o) => o.id === optionId) : undefined;

  const createOption = useCreateShippingOption(session, axios);
  const updateOption = useUpdateShippingOption(session, axios);
  const isSubmitting = createOption.isPending || updateOption.isPending;
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<ShippingOptionValues>({
    resolver: zodResolver(ShippingOptionSchema),
    defaultValues: emptyValues(),
  });
  const {
    fields: bandFields,
    append: appendBand,
    remove: removeBand,
  } = useFieldArray({ control: form.control, name: "weightTiers" });

  const homeCountry = useMemo(
    () => homeCountryFromCurrency(activeStoreCurrency),
    [activeStoreCurrency],
  );

  useEffect(() => {
    if (existing) form.reset(toFormValues(existing, homeCountry));
  }, [existing, form, homeCountry]);

  const pricingMode = form.watch("pricingMode");
  const bands = form.watch("weightTiers");
  const hasHeavierBand = form.watch("hasHeavierBand");
  const freeShippingEnabled = form.watch("freeShippingEnabled");

  const heaviestKg = Math.max(
    0,
    ...bands.map((b) => Number(b.maxWeightKg)).filter((n) => n > 0),
  );
  const bandCount = bandFields.length + (hasHeavierBand ? 1 : 0);
  const bandsError =
    form.formState.errors.weightTiers?.message ??
    form.formState.errors.weightTiers?.root?.message;

  const canSubmit = isEdit ? canUpdate : canCreate && !!activeStoreId;

  const saved = useDone();
  const onSubmit = async (values: ShippingOptionValues) => {
    const payload = toShippingOptionInput(values);
    try {
      setSubmitError(null);
      if (existing) {
        // No isActive here: editing shouldn't switch a paused option back on.
        await updateOption.mutateAsync({ id: existing.id, ...payload });
      } else {
        await createOption.mutateAsync({
          storeId: activeStoreId!,
          ...payload,
          isActive: true,
        });
      }
      saved.leave(() => router.push(SHIPPING_HREF));
    } catch (err) {
      const message = extractErrorMessage(err);
      setSubmitError(message);
      toast.error(message);
    }
  };

  if (isEdit && isPending) return <Loading />;

  // A stale link, or one from another store. A blank form here would add a
  // second option on save.
  if (isEdit && !existing) {
    return (
      <EmptyState
        icon={<Truck />}
        title="Shipping option not found"
        description="It may have been deleted, or it belongs to a different store."
        primaryAction={{ label: "Back to shipping", href: SHIPPING_HREF }}
      />
    );
  }

  return (
    <div className={SETTINGS_WIDTH}>
      <BackButton href={SHIPPING_HREF} label="Back to shipping" />
      <PageHeader
        title={isEdit ? "Edit shipping option" : "Add shipping option"}
      />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="mt-6 space-y-9 pb-6"
          noValidate
        >
          <SettingsGroup
            title="The option"
            description="What shoppers choose at checkout, and which of them see it."
          >
            <FormField
              name="name"
              control={form.control}
              render={({ field }) => (
                <FormItem className="col-span-full">
                  <FormLabel required>Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. Lagos Island, Nationwide"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="regions"
              control={form.control}
              render={({ field }) => (
                <FormItem className="col-span-full">
                  <FormLabel>Delivers to</FormLabel>
                  <RegionPicker
                    value={field.value}
                    onChange={field.onChange}
                    homeCountry={homeCountry}
                  />
                  <SettingsHint>
                    {field.value.length === 0
                      ? "No regions picked, so shoppers in every state see this option. Pick regions to limit it."
                      : "Shoppers see this option when the state they enter at checkout is on this list."}
                  </SettingsHint>
                  <FormMessage />
                </FormItem>
              )}
            />
          </SettingsGroup>

          <SettingsGroup
            title="Delivery fee"
            description="What the shopper pays for delivery."
          >
            <FormField
              name="pricingMode"
              control={form.control}
              render={({ field }) => (
                <FormItem className="col-span-full">
                  <FormLabel>How do you charge for delivery?</FormLabel>
                  <FormControl>
                    <RadioGroup
                      value={field.value}
                      onValueChange={field.onChange}
                      className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                    >
                      {PRICING_CHOICES.map((choice) => (
                        <Label
                          key={choice.value}
                          htmlFor={`pricing-mode-${choice.value}`}
                          className={cn(
                            "flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2.5 text-sm font-normal",
                            field.value === choice.value &&
                              "border-primary ring-1 ring-primary/30",
                          )}
                        >
                          <RadioGroupItem
                            value={choice.value}
                            id={`pricing-mode-${choice.value}`}
                            className="mt-0.5"
                          />
                          <span className="space-y-0.5 leading-snug">
                            <span className="block font-medium">
                              {choice.title}
                            </span>
                            <span className="block text-[13px] text-muted-foreground">
                              {choice.description}
                            </span>
                          </span>
                        </Label>
                      ))}
                    </RadioGroup>
                  </FormControl>
                </FormItem>
              )}
            />

            {pricingMode === "flat" ? (
              <FormField
                name="price"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>
                      Delivery fee ({activeStoreCurrency})
                    </FormLabel>
                    <FormControl>
                      <Input type="number" min={0} placeholder="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <div className="col-span-full space-y-2">
                <div className={cn(BAND_GRID, "text-sm font-medium")}>
                  <span>Order weight</span>
                  <span>Delivery fee ({activeStoreCurrency})</span>
                </div>

                {bandFields.map((band, i) => (
                  <div key={band.id} className={BAND_GRID}>
                    <FormField
                      name={`weightTiers.${i}.maxWeightKg`}
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              step="any"
                              inputMode="decimal"
                              placeholder="2"
                              aria-label={`Band ${i + 1} weight limit in kg`}
                              leftIcon={<span className="text-sm">Up to</span>}
                              rightIcon={<span className="text-sm">kg</span>}
                              className="pl-14"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      name={`weightTiers.${i}.amount`}
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              placeholder="0"
                              aria-label={`Band ${i + 1} delivery fee`}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-10 text-muted-foreground"
                      onClick={() => removeBand(i)}
                      aria-label={`Remove band ${i + 1}`}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                ))}

                {hasHeavierBand && (
                  <div className={BAND_GRID}>
                    <div className="flex h-10 items-center rounded-md border border-dashed px-3 text-sm text-muted-foreground">
                      {heaviestKg > 0 ? `Over ${heaviestKg} kg` : "Any weight"}
                    </div>
                    <FormField
                      name="heavierAmount"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              placeholder="0"
                              aria-label="Delivery fee for heavier orders"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-10 text-muted-foreground"
                      onClick={() => form.setValue("hasHeavierBand", false)}
                      aria-label="Remove the band for heavier orders"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                )}

                {bandsError && (
                  <p className="text-sm text-destructive">{bandsError}</p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={bandCount >= MAX_WEIGHT_BANDS}
                    onClick={() => appendBand(EMPTY_BAND)}
                  >
                    <Plus className="size-4" />
                    Add weight band
                  </Button>
                  {!hasHeavierBand && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={bandCount >= MAX_WEIGHT_BANDS}
                      onClick={() => form.setValue("hasHeavierBand", true)}
                    >
                      <Plus className="size-4" />
                      Add a fee for heavier orders
                    </Button>
                  )}
                </div>

                {!hasHeavierBand && (
                  <SettingsHint className="text-foreground">
                    {heaviestKg > 0
                      ? `Customers can't pick this option if their order is over ${heaviestKg} kg.`
                      : "Customers can't pick this option if their order is too heavy."}
                  </SettingsHint>
                )}
                <SettingsHint>
                  Uses the weight set on each product variant, multiplied by
                  quantity. Products without a weight count as 0 kg.
                </SettingsHint>
              </div>
            )}
          </SettingsGroup>

          <SettingsGroup title="Free delivery">
            <FormField
              name="freeShippingEnabled"
              control={form.control}
              render={({ field }) => (
                <div className="col-span-full">
                  <SwitchRow
                    label="Free delivery on bigger orders"
                    description="No fee once the order reaches an amount you set."
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </div>
              )}
            />

            {freeShippingEnabled && (
              <FormField
                name="freeShippingThreshold"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>
                      Free when the order is at least ({activeStoreCurrency})
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        placeholder="200000"
                        {...field}
                      />
                    </FormControl>
                    <SettingsHint>
                      Counts the items in the cart after discounts, not the
                      delivery fee.
                    </SettingsHint>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </SettingsGroup>

          <FormError message={submitError ?? undefined} />

          <FormActionBar>
            <Button
              type="submit"
              disabled={!canSubmit || isSubmitting}
              isLoading={isSubmitting}
              busyLabel={isEdit ? "Saving" : "Adding"}
              doneLabel={isEdit ? "Saved" : "Added"}
              isDone={saved.isDone}
            >
              {isEdit ? "Save changes" : "Add option"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(SHIPPING_HREF)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          </FormActionBar>
        </form>
      </Form>
    </div>
  );
}

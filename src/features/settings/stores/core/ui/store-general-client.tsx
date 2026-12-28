/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import FormError from "@/shared/ui/form-error";
import { Input } from "@/shared/ui/input";
import { cn } from "@/lib/utils";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormControl,
} from "@/shared/ui/form";
import {
  OptionField,
  SETTINGS_WIDTH,
  SettingsGroup,
  SettingsHint,
  SwitchRow,
  SwitchRows,
} from "@/shared/ui/settings-group";

import Image from "next/image";
import { useDropzone } from "react-dropzone";
import { ImagePlus, Lock, Trash2 } from "lucide-react";

import { useStores } from "../hooks/use-stores";
import type { Store } from "../types/store.type";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import type { UpdateStorePayload } from "../types/store.type";

import { StoreSchema, StoreFormValues } from "../schema/stores.schema";
import {
  currencyOptions,
  defaultLocaleOptions,
} from "../../../account/config/general-settings.config";
import { slugify } from "@/shared/utils/slugify";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  DISPLAY_CURRENCIES,
  offeredCurrencies,
} from "../config/display-currencies";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { StoreEmailRecipients } from "./store-email-recipients";
import Modal from "@/shared/ui/modal";
import { StoreBookingsSwitch } from "./store-bookings-switch";
import { StoreDirectFulfilmentSwitch } from "./store-direct-fulfilment-switch";

// supportedCurrencies holds the currencies shoppers can view prices in.
// New stores get their own currency in it by default, which is never a
// conversion, so it's left out here, as are codes saved before the list was
// narrowed; an empty result means the switch is off.
function formValuesFromStore(store: Store): StoreFormValues {
  const shown = offeredCurrencies(
    store.defaultCurrency,
    store.supportedCurrencies,
  );

  return {
    name: store.name ?? "",
    slug: store.slug ?? "",
    defaultCurrency: store.defaultCurrency ?? "NGN",
    defaultLocale: store.defaultLocale ?? "en-NG",
    isActive: !!store.isActive,
    base64Image: null,
    coverImageAltText: (store as any).imageAltText ?? "",
    removeImage: false,
    supportedCurrencies: shown,
    showConvertedPrices: shown.length > 0,
    storeEmail: store.storeEmail ?? "",
  };
}

export default function StoreGeneralClient({ storeId }: { storeId: string }) {
  const { stores, isLoading, fetchError } = useStores();

  const store = useMemo<Store | null>(
    () => stores.find((s) => s.id === storeId) ?? null,
    [stores, storeId],
  );

  const saved = useDone();
  const updateStore = useUpdateMutation<UpdateStorePayload>({
    endpoint: store ? `/api/stores/${store.id}` : "/api/stores/__placeholder",
    successMessage: null,
    refetchKey: "stores accessible-stores",
    method: "PATCH",
  });

  const form = useForm<StoreFormValues>({
    resolver: zodResolver(StoreSchema),
    defaultValues: {
      name: "",
      slug: "",
      defaultCurrency: "NGN",
      defaultLocale: "en-NG",
      isActive: true,
      base64Image: null,
      coverImageAltText: "",
      removeImage: false,
      supportedCurrencies: [],
      showConvertedPrices: false,
      storeEmail: "",
    } as any,
    mode: "onChange",
  });

  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Asked before a live store's switch goes off: on save its website stops.
  const [confirmOffline, setConfirmOffline] = useState(false);

  // watch name to (optionally) keep slug updated (only if you still store slug)
  const nameValue = useWatch({ control: form.control, name: "name" });
  const defaultCurrencyValue = useWatch({
    control: form.control,
    name: "defaultCurrency",
  });
  const showConvertedPrices = useWatch({
    control: form.control,
    name: "showConvertedPrices",
  });

  // If you want slug locked for edit mode, keep it untouched.
  // If you want to auto-update slug ONLY when slug is empty, do this:
  useEffect(() => {
    const currentSlug = form.getValues("slug");
    if (!currentSlug) {
      const next = slugify(nameValue || "");
      if (next && next !== currentSlug) {
        form.setValue("slug", next, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
    }
  }, [nameValue, form]);

  // Populate form once store loads/changes
  useEffect(() => {
    if (!store) return;

    form.reset(formValuesFromStore(store));

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviewImage((store as any).imageUrl ?? null);
    setSubmitError(null);
  }, [storeId, store, form]);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;

        setPreviewImage(base64);
        form.setValue("base64Image" as any, base64 as any, {
          shouldDirty: true,
          shouldValidate: true,
        });

        form.setValue("removeImage" as any, false as any, {
          shouldDirty: true,
          shouldValidate: false,
        });
      };

      reader.readAsDataURL(file);
    },
    [form],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [] },
    multiple: false,
  });

  const clearImage = () => {
    setPreviewImage(null);

    form.setValue("base64Image" as any, null as any, {
      shouldDirty: true,
      shouldValidate: true,
    });

    // in edit page: clearing means remove existing stored image
    form.setValue("removeImage" as any, true as any, {
      shouldDirty: true,
      shouldValidate: false,
    });
  };

  if (isLoading && stores.length === 0) return <Loading />;

  if (fetchError && stores.length === 0) {
    return (
      <p className="text-sm text-destructive">
        Failed to load store: {fetchError}
      </p>
    );
  }

  if (!store) {
    return (
      <EmptyState
        title="Store not found"
        description="This store may have been removed or you may not have access."
      />
    );
  }

  const onSubmit = async (values: StoreFormValues) => {
    setSubmitError(null);

    const own = values.defaultCurrency.toUpperCase();
    const shown = (values.supportedCurrencies ?? []).filter((c) => c !== own);
    if (values.showConvertedPrices && shown.length === 0) {
      form.setError("supportedCurrencies", {
        message: "Choose at least one currency, or turn this off.",
      });
      return;
    }

    await updateStore(
      {
        name: values.name,
        slug: values.slug,
        defaultLocale: values.defaultLocale,
        isActive: values.isActive,
        base64Image: values.base64Image,
        coverImageAltText: values.coverImageAltText,
        removeImage: values.removeImage,
        supportedCurrencies: values.showConvertedPrices ? shown : [],
        storeEmail: values.storeEmail,
      } as any,
      setSubmitError,
      () => saved.show(),
    );
  };

  const onCancel = () => {
    if (!store) return;

    form.reset(formValuesFromStore(store));

    setPreviewImage((store as any).imageUrl ?? null);
    setSubmitError(null);
  };

  const convertedExample = defaultCurrencyValue === "GBP" ? "$24.99" : "£24.99";

  const isDirty = form.formState.isDirty;
  const saving = form.formState.isSubmitting;

  return (
    <section className={SETTINGS_WIDTH}>
      <Form {...form}>
        <div className="space-y-9 pb-6">
          <SettingsGroup
            title="Store details"
            description="What customers see on receipts, emails and your website."
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Store name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="My Store"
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
              name="storeEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Store email</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="store@example.com"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <SwitchRows>
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <SwitchRow
                    label="Store is active"
                    description="Turn this off to take your website offline."
                    checked={!!field.value}
                    onCheckedChange={(on) =>
                      !on && store.isActive
                        ? setConfirmOffline(true)
                        : field.onChange(on)
                    }
                  />
                )}
              />
            </SwitchRows>
          </SettingsGroup>

          <SettingsGroup
            title="Store image"
            description="A logo or cover picture for this store."
          >
            <div className="col-span-full space-y-3">
              {/* Upload errors; hidden while empty so they don't add a gap */}
              <FormField
                control={form.control}
                name={"base64Image" as any}
                render={() => (
                  <FormItem className="empty:hidden">
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={"removeImage" as any}
                render={() => (
                  <FormItem className="empty:hidden">
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div
                {...getRootProps()}
                className={cn(
                  "flex w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-input p-6 text-center transition-colors",
                  "hover:border-primary",
                  isDragActive && "border-primary",
                )}
              >
                <input {...getInputProps()} />

                {previewImage ? (
                  <Image
                    src={previewImage}
                    alt="Store image"
                    className="rounded-md object-contain"
                    style={{ height: 96, width: "auto" }}
                    width={192}
                    height={96}
                  />
                ) : (
                  <ImagePlus
                    className="size-6 text-muted-foreground"
                    aria-hidden
                  />
                )}

                <p className="text-sm text-muted-foreground">
                  {isDragActive
                    ? "Drop the picture here"
                    : previewImage
                      ? "Drag a new picture here, or click to choose one"
                      : "Drag a picture here, or click to choose one"}
                </p>
              </div>

              {previewImage ? (
                <button
                  type="button"
                  onClick={clearImage}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] text-destructive hover:underline"
                >
                  <Trash2 className="size-3.5" />
                  Remove image
                </button>
              ) : null}
            </div>
          </SettingsGroup>

          <SettingsGroup
            title="Currency and language"
            description="How prices and dates are written on your website."
          >
            <FormField
              control={form.control}
              name="defaultCurrency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Currency</FormLabel>
                  {/* Read-only: prices are plain amounts in this
                      currency, so changing it would relabel them
                      (the backend refuses it too). */}
                  <div className="flex h-10 items-center justify-between gap-2 rounded-md border bg-muted/40 px-4 text-sm">
                    <span>
                      {currencyOptions.find((o) => o.value === field.value)
                        ?.label ?? field.value}
                    </span>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="text-muted-foreground hover:text-foreground"
                          aria-label="Why can't the currency be changed?"
                        >
                          <Lock className="size-4" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-60">
                        Your prices are saved in this currency, so it can&apos;t
                        be changed.
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="defaultLocale"
              render={({ field }) => (
                <OptionField
                  label="Language"
                  field={field}
                  options={defaultLocaleOptions}
                  required={false}
                />
              )}
            />

            <SwitchRows>
              <FormField
                control={form.control}
                name="showConvertedPrices"
                render={({ field }) => (
                  <SwitchRow
                    label="Show prices in visitors' currencies"
                    description={`Shoppers abroad see and pay in their currency, such as ${convertedExample}, through SalesCenta. You're paid your ${defaultCurrencyValue} price.`}
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </SwitchRows>

            {showConvertedPrices ? (
              <FormField
                control={form.control}
                name="supportedCurrencies"
                render={({ field }) => {
                  const current = Array.isArray(field.value) ? field.value : [];
                  const toggle = (code: string, checked: boolean) => {
                    field.onChange(
                      checked
                        ? Array.from(new Set([...current, code]))
                        : current.filter((c) => c !== code),
                    );
                  };

                  return (
                    <FormItem className="col-span-full gap-3">
                      <div className="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
                        {currencyOptions
                          .filter(
                            (o) =>
                              DISPLAY_CURRENCIES.includes(o.value) &&
                              o.value !== defaultCurrencyValue,
                          )
                          .map((option) => (
                            <label
                              key={option.value}
                              className="flex cursor-pointer items-center gap-2 text-sm select-none"
                            >
                              <Checkbox
                                checked={current.includes(option.value)}
                                onCheckedChange={(v) =>
                                  toggle(option.value, !!v)
                                }
                              />
                              {option.label}
                            </label>
                          ))}
                      </div>
                      <SettingsHint>
                        Converted at daily exchange rates, plus a margin for
                        card and conversion costs (GBP 4%, EUR 5%, USD and CAD
                        5.5%), then rounded up to a price ending in .99.
                      </SettingsHint>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />
            ) : null}
          </SettingsGroup>

          <SettingsGroup
            title="Bookings and orders"
            description="Saved as soon as you change it."
          >
            <SwitchRows>
              <StoreBookingsSwitch storeId={store.id} />
              <StoreDirectFulfilmentSwitch storeId={store.id} />
            </SwitchRows>
          </SettingsGroup>

          <StoreEmailRecipients
            storeId={store.id}
            storeEmail={store.storeEmail ?? ""}
          />

          <FormError message={submitError ?? undefined} />
        </div>

        <Modal
          isOpen={confirmOffline}
          onClose={() => setConfirmOffline(false)}
          title={`Take ${store.name} offline?`}
          confirmText="Turn off"
          onConfirm={() => {
            form.setValue("isActive", false, {
              shouldDirty: true,
              shouldValidate: true,
            });
            setConfirmOffline(false);
          }}
        >
          <p className="text-sm leading-relaxed text-muted-foreground">
            Once you save, its website shows &ldquo;This store doesn&apos;t
            exist&rdquo; and customers can&apos;t order from it until you turn
            it back on.
          </p>
        </Modal>

        <FormActionBar>
          <Button
            type="button"
            onClick={form.handleSubmit(onSubmit)}
            disabled={!isDirty || saving}
            isLoading={saving}
            busyLabel="Saving"
            doneLabel="Saved"
            isDone={saved.isDone}
          >
            Save changes
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={!isDirty || saving}
          >
            Cancel
          </Button>
        </FormActionBar>
      </Form>
    </section>
  );
}

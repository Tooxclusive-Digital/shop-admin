/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useDropzone } from "react-dropzone";
import { CalendarCheck, ImagePlus, ShoppingBag, Trash2 } from "lucide-react";

import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import FormError from "@/shared/ui/form-error";
import {
  OptionField,
  SETTINGS_WIDTH,
  SettingsGroup,
  SettingsHint,
  SwitchRow,
  SwitchRows,
} from "@/shared/ui/settings-group";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { cn } from "@/lib/utils";
import { slugify } from "@/shared/utils/slugify";
import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { NAV_CONTEXT_KEY } from "@/features/admin-nav/hooks/use-nav-context";
import { ProductChoiceTile } from "@/features/products/core/ui/product-choice-tile";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useUpgradePrompt } from "@/features/subscription/hooks/use-upgrade-prompt";
import { UpgradePromptDialog } from "@/features/subscription/ui/upgrade-prompt-dialog";
import {
  currencyOptions,
  defaultLocaleOptions,
} from "../../../account/config/general-settings.config";
import { StoreFormValues, StoreSchema } from "../schema/stores.schema";
import type { CreateStorePayload } from "../types/store.type";

/**
 * Creating a store, on its own page: with the store's address, currency
 * and cover image it outgrew a modal, which had to scroll. Once created,
 * the new store becomes the active one, since the next things to do
 * (inventory, the website) happen inside it.
 */

const STORE_ROOT_DOMAIN = "salescenta.com";
const LIST_HREF = "/settings/stores";

const currencyMeta = {
  GBP: { label: "GBP", symbol: "£", flag: "🇬🇧" },
  USD: { label: "USD", symbol: "$", flag: "🇺🇸" },
  CAD: { label: "CAD", symbol: "$", flag: "🇨🇦" },
} as const;

type SupportedCurrency = keyof typeof currencyMeta;

/** A store address's own part: lowercase letters, numbers and hyphens. */
const toSubdomain = (raw: string) =>
  raw
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 63);

export function CreateStoreClient() {
  const router = useRouter();
  const { setActiveStoreId } = useStoreScope();
  const upgradePrompt = useUpgradePrompt();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  // Follows the name until the merchant types their own address.
  const [subdomainEdited, setSubdomainEdited] = useState(false);
  // Bookings are per store: a salon beside a shop takes them, the shop
  // doesn't. Yes gives this store Bookings and starts it on a booking theme.
  const [takesBookings, setTakesBookings] = useState(false);
  const queryClient = useQueryClient();

  const form = useForm<StoreFormValues>({
    resolver: zodResolver(StoreSchema),
    defaultValues: {
      name: "",
      slug: "",
      storeEmail: "",
      subdomain: "",
      defaultCurrency: "NGN",
      defaultLocale: "en-NG",
      isActive: true,
      supportedCurrencies: [],
      base64Image: null,
      coverImageAltText: "",
      removeImage: false,
    },
    mode: "onChange",
  });

  const nameValue = useWatch({ control: form.control, name: "name" });

  useEffect(() => {
    const slug = slugify(nameValue || "");
    if (form.getValues("slug") !== slug) {
      form.setValue("slug", slug, { shouldDirty: true, shouldValidate: true });
    }
    if (!subdomainEdited) {
      form.setValue("subdomain", toSubdomain(slug), { shouldDirty: true });
    }
  }, [nameValue, form, subdomainEdited]);

  const saved = useDone();
  const createStore = useCreateMutation<CreateStorePayload>({
    endpoint: "/api/stores",
    successMessage: null,
    refetchKey: "stores accessible-stores",
    // Hitting maxStores opens the upgrade dialog instead of just the
    // generic error toast — an account owner can act on this immediately.
    onError: (_msg, rawError) => upgradePrompt.handleError(rawError),
  });

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        setPreviewImage(base64);
        form.setValue("base64Image", base64, { shouldDirty: true });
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
    form.setValue("base64Image", null, { shouldDirty: true });
  };

  const onSubmit = async (values: StoreFormValues) => {
    setSubmitError(null);

    // Without an address the store has no website to build or share.
    const subdomain = (values.subdomain ?? "").replace(/-+$/, "");
    if (subdomain.length < 3) {
      form.setError("subdomain", {
        message: "Choose an address of at least 3 letters or numbers",
      });
      return;
    }

    const created: any = await createStore(
      {
        name: values.name,
        slug: values.slug,
        storeEmail: values.storeEmail,
        domain: `${subdomain}.${STORE_ROOT_DOMAIN}`,
        defaultCurrency: values.defaultCurrency,
        defaultLocale: values.defaultLocale,
        isActive: values.isActive,
        supportedCurrencies: values.supportedCurrencies ?? [],
        base64Image: values.base64Image,
        coverImageAltText: values.coverImageAltText,
        ...(takesBookings ? { takesBookings: true } : {}),
      },
      setSubmitError,
    );

    const id = created?.data?.id ?? created?.id;
    if (!id) return;
    // The sidebar shows Bookings for it straight away.
    if (takesBookings) {
      await queryClient.invalidateQueries({ queryKey: ["accessible-stores"] });
      await queryClient.invalidateQueries({ queryKey: NAV_CONTEXT_KEY });
    }
    await setActiveStoreId(id);
    saved.leave(() => router.push(LIST_HREF));
  };

  return (
    <div className={SETTINGS_WIDTH}>
      <BackButton href={LIST_HREF} label="Back to store settings" />
      <PageHeader title="New store" />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="mt-6 space-y-9 pb-6"
        >
          {/* Asked first and as two described choices: a checkbox lower
              down was easy to miss, and the answer shapes the whole store
              (Bookings in its sidebar, a booking theme for its site). */}
          <SettingsGroup
            title="What it's for"
            description="This decides what the store starts with."
          >
            <div
              role="radiogroup"
              aria-label="What's this store for?"
              className="col-span-full grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <ProductChoiceTile
                selected={!takesBookings}
                onSelect={() => setTakesBookings(false)}
                icon={<ShoppingBag />}
                title="Selling products"
                body="A shop with stock, orders and delivery."
              />
              <ProductChoiceTile
                selected={takesBookings}
                onSelect={() => setTakesBookings(true)}
                icon={<CalendarCheck />}
                title="Taking bookings"
                body="Appointments for services, like a salon or studio. It can sell products too."
              />
            </div>
          </SettingsGroup>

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

            <FormField
              control={form.control}
              name="subdomain"
              render={({ field }) => (
                <FormItem className="col-span-full">
                  <FormLabel required>Website address</FormLabel>
                  <div className="flex items-stretch overflow-hidden rounded-md border border-input shadow-xs">
                    <FormControl>
                      <Input
                        value={field.value ?? ""}
                        placeholder="yourstore"
                        className="rounded-none border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                        onChange={(e) => {
                          setSubdomainEdited(true);
                          field.onChange(toSubdomain(e.target.value));
                        }}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <div className="flex shrink-0 items-center border-l bg-muted px-3 text-sm text-muted-foreground">
                      .{STORE_ROOT_DOMAIN}
                    </div>
                  </div>
                  <SettingsHint>
                    Where shoppers find this store. You can connect your own
                    domain later.
                  </SettingsHint>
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
                    description="Customers can't reach a store that's off."
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </SwitchRows>
          </SettingsGroup>

          <SettingsGroup
            title="Currency and language"
            description="Choose the currency carefully. It can't be changed once the store is made."
          >
            <FormField
              control={form.control}
              name="defaultCurrency"
              render={({ field }) => (
                <OptionField
                  label="Currency"
                  field={field}
                  options={currencyOptions}
                />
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
                />
              )}
            />

            <FormField
              control={form.control}
              name="supportedCurrencies"
              render={({ field }) => {
                const options: SupportedCurrency[] = ["GBP", "USD", "CAD"];
                const current = (
                  Array.isArray(field.value) ? field.value : []
                ) as SupportedCurrency[];
                const toggle = (code: SupportedCurrency, checked: boolean) =>
                  field.onChange(
                    checked
                      ? Array.from(new Set([...current, code]))
                      : current.filter((x) => x !== code),
                  );

                return (
                  <FormItem className="col-span-full gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-medium">Other currencies</p>
                      <SettingsHint>
                        Optional. Shoppers can see prices in these too.
                      </SettingsHint>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {options.map((code) => {
                        const meta = currencyMeta[code];
                        const checked = current.includes(code);
                        return (
                          <label
                            key={code}
                            className={cn(
                              "flex h-10 cursor-pointer items-center justify-between rounded-md border border-input px-3 text-sm transition-colors select-none hover:border-foreground/30",
                              checked && "border-primary hover:border-primary",
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <span aria-hidden="true">{meta.flag}</span>
                              <span className="font-medium">{meta.label}</span>
                              <span className="text-muted-foreground">
                                {meta.symbol}
                              </span>
                            </span>
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(v) => toggle(code, !!v)}
                              aria-label={`Toggle ${meta.label}`}
                            />
                          </label>
                        );
                      })}
                    </div>
                  </FormItem>
                );
              }}
            />
          </SettingsGroup>

          <SettingsGroup
            title="Store image"
            description="Optional. A logo or cover picture for this store."
          >
            <div className="col-span-full space-y-3">
              <div
                {...getRootProps()}
                className={cn(
                  "flex w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-input p-6 text-center transition-colors hover:border-primary",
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

          <FormError message={submitError ?? undefined} />

          <FormActionBar>
            <Button
              type="submit"
              isLoading={form.formState.isSubmitting}
              busyLabel="Creating"
              doneLabel="Created"
              isDone={saved.isDone}
            >
              Create store
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(LIST_HREF)}
              disabled={form.formState.isSubmitting}
            >
              Cancel
            </Button>
          </FormActionBar>
        </form>
      </Form>

      <UpgradePromptDialog
        details={upgradePrompt.details}
        onOpenChange={upgradePrompt.onOpenChange}
      />
    </div>
  );
}

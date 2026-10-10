/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useDropzone } from "react-dropzone";
import {
  CalendarCheck,
  ImageIcon,
  ShoppingBag,
  Trash2,
  UploadCloud,
} from "lucide-react";

import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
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

  const createStore = useCreateMutation<CreateStorePayload>({
    endpoint: "/api/stores",
    successMessage: "Store created",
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
    router.push(LIST_HREF);
  };

  return (
    <div className="mx-auto space-y-6">
      <BackButton href={LIST_HREF} label="Back to store settings" />
      <PageHeader
        title="New store"
        description="A separate store with its own website, orders and customers."
      />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6 md:max-w-2xl"
        >
          {/* Asked first and as two described choices: a checkbox lower
              down was easy to miss, and the answer shapes the whole store
              (Bookings in its sidebar, a booking theme for its site). */}
          <div className="space-y-2">
            <div className="text-sm font-medium">
              What&apos;s this store for?
            </div>
            <div
              role="radiogroup"
              aria-label="What's this store for?"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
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
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          </div>

          <FormField
            control={form.control}
            name="subdomain"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Store URL</FormLabel>
                <FormControl>
                  <div className="flex items-stretch overflow-hidden rounded-lg border">
                    <Input
                      value={field.value ?? ""}
                      placeholder="yourstore"
                      className="rounded-none border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                      onChange={(e) => {
                        setSubdomainEdited(true);
                        field.onChange(toSubdomain(e.target.value));
                      }}
                      onBlur={field.onBlur}
                    />
                    <div className="flex shrink-0 items-center border-l bg-muted px-3 text-sm font-medium text-muted-foreground">
                      .{STORE_ROOT_DOMAIN}
                    </div>
                  </div>
                </FormControl>
                <div className="text-xs text-muted-foreground">
                  Where shoppers find this store. You can connect your own
                  domain later.
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="defaultCurrency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Default currency</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {currencyOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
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
              name="defaultLocale"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Default locale</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select locale" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {defaultLocaleOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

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
                <FormItem className="space-y-2">
                  <div>
                    <FormLabel>Additional currencies</FormLabel>
                    <div className="text-xs text-muted-foreground">
                      Optional. Shoppers can see prices in these too.
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {options.map((code) => {
                      const meta = currencyMeta[code];
                      const checked = current.includes(code);
                      return (
                        <label
                          key={code}
                          className={cn(
                            "flex cursor-pointer select-none items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-muted/40",
                            checked && "border-primary ring-1 ring-primary/30",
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

          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between rounded-lg border px-3 py-2.5">
                <div>
                  <FormLabel className="font-medium">Store is active</FormLabel>
                  <div className="text-xs text-muted-foreground">
                    Inactive stores are not reachable by customers.
                  </div>
                </div>
                <FormControl>
                  <Checkbox
                    checked={!!field.value}
                    onCheckedChange={(v) => field.onChange(!!v)}
                    aria-label="Store is active"
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">Cover image</div>
                <div className="text-xs text-muted-foreground">
                  Optional. A logo or cover for the store.
                </div>
              </div>
              {previewImage ? (
                <button
                  type="button"
                  onClick={clearImage}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline"
                >
                  <Trash2 className="size-3.5" />
                  Remove
                </button>
              ) : null}
            </div>
            <div
              {...getRootProps()}
              className={cn(
                "flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed p-6 hover:border-primary",
                isDragActive && "border-primary",
              )}
            >
              <input {...getInputProps()} />
              {previewImage ? (
                <Image
                  src={previewImage}
                  alt="Store cover"
                  className="rounded-lg object-cover"
                  width={120}
                  height={72}
                />
              ) : (
                <ImageIcon className="size-8 text-muted-foreground" />
              )}
              <div className="mt-3 flex flex-col items-center gap-1 text-sm text-muted-foreground">
                {isDragActive ? (
                  <p className="text-primary">Drop the file here…</p>
                ) : (
                  <>
                    <UploadCloud className="size-4" />
                    <p>Drag & drop or click to upload</p>
                  </>
                )}
              </div>
            </div>
          </div>

          {submitError && (
            <p className="text-sm text-destructive">{submitError}</p>
          )}

          <FormActionBar>
            <Button type="submit" isLoading={form.formState.isSubmitting}>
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

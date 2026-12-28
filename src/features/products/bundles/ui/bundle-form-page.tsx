/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { AppImage } from "@/shared/ui/app-image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import Loading from "@/shared/ui/loading";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/shared/ui/form";
import { Label } from "@/shared/ui/label";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { SectionHeading } from "@/shared/ui/section-heading";
import { TiptapEditor } from "@/shared/ui/tiptap-editor";
import { Package, Plus, X } from "lucide-react";
import { ProductPickerSheet } from "@/shared/ui/product-picker-sheet";
import { CategoryCheckboxPicker } from "@/features/products/categories/ui/category-checkbox-picker";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  useCreateBundle,
  useUpdateBundle,
  useGetBundleComponents,
  useUpdateBundleComponents,
  useBundleItemOptions,
} from "../hooks/use-bundles";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  BundleItemOptionsPanel,
  normaliseOptionName,
  offeredSummary,
} from "./bundle-item-options";
import { useGetProduct } from "@/features/products/core/hooks/use-product";
import { useGenerateProductContent } from "@/features/products/core/hooks/use-generate-product-content";
import { GenerateProductContentButton } from "@/features/products/core/ui/generate-product-content-button";
import {
  useProductImageEditor,
  type SavedProductImage,
} from "@/features/products/core/hooks/use-product-image-editor";
import { ProductImagesCard } from "@/features/products/core/ui/product-images-card";
import { ViewLiveProductButton } from "@/features/products/core/ui/view-live-product-button";
import { ProductStatusSelect } from "@/features/products/core/ui/product-status-select";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { MediaLibrary } from "@/features/content/files/ui/media-library";
import type { BundleComponentProduct } from "../types/bundle.type";
import { BundleSchema, type BundleFormValues } from "../schema/bundle.schema";
import { toast } from "sonner";

type ComponentRow = {
  /** The row's own key: the same product can be two items. */
  key: string;
  componentProductId: string;
  quantity: number;
  productName: string;
  slug: string;
  imageUrl: string | null;
  /** Null offers every active variant. */
  allowedVariantIds: string[] | null;
  /** A choice item: shoppers pick one of these products. */
  choices: { productId: string; name: string }[] | null;
  /** The name of the pick, e.g. "Scent". */
  choiceLabel: string;
  /** The item's own name, e.g. "Deluxe Bath Sheet" for one size of a
   * product the bundle holds twice. Sent back on save, or saving wipes it. */
  label: string;
};

// The generator takes up to 20 lines of 200 characters. A choice listed in
// full (27 throw blankets) ran past that and every generate was refused.
const MAX_GENERATE_ITEMS = 20;
const MAX_GENERATE_LINE = 200;

function generateItemLine(c: ComponentRow): string {
  const qty = c.quantity > 1 ? ` x${c.quantity}` : "";
  if (!c.choices) {
    return `${c.label.trim() || c.productName}${qty}`.slice(
      0,
      MAX_GENERATE_LINE,
    );
  }
  const head = `${c.choiceLabel.trim() || "Choice"}${qty}, one of ${c.choices.length}: `;
  const room = MAX_GENERATE_LINE - head.length - " and 999 more".length;
  const shown: string[] = [];
  let used = 0;
  for (const { name } of c.choices) {
    const add = (shown.length ? 2 : 0) + name.length;
    if (used + add > room) break;
    shown.push(name);
    used += add;
  }
  const rest = c.choices.length - shown.length;
  return `${head}${shown.join(", ")}${rest ? ` and ${rest} more` : ""}`.slice(
    0,
    MAX_GENERATE_LINE,
  );
}

let rowSeq = 0;
const newRowKey = () => `new-${Date.now()}-${rowSeq++}`;

// Same limit as a simple product — the backend caps every non-variable
// product at 9.
const MAX_BUNDLE_IMAGES = 9;
const NO_IMAGES: SavedProductImage[] = [];

function detailToRows(items: BundleComponentProduct[]): ComponentRow[] {
  return items.map((i) => ({
    key: i.id,
    componentProductId: i.componentProductId,
    quantity: i.quantity,
    productName: i.productName,
    slug: i.productSlug,
    imageUrl: i.imageUrl,
    allowedVariantIds: i.allowedVariantIds ?? null,
    choices: i.choiceProductIds?.length ? i.choices : null,
    choiceLabel: i.choiceLabel ?? "",
    label: i.label ?? "",
  }));
}

export function BundleFormPage({ bundleId }: { bundleId?: string }) {
  const router = useRouter();
  const { activeStoreId } = useStoreScope();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const mode = bundleId ? "edit" : "create";

  const { data: componentsDetail, isLoading: isComponentsLoading } =
    useGetBundleComponents(bundleId ?? null, session, axios);
  const { data: bundleProduct, isLoading: isProductLoading } = useGetProduct(
    bundleId ?? "",
    session,
  );

  const createBundle = useCreateBundle(axios);
  const updateBundle = useUpdateBundle(axios);
  const updateBundleComponents = useUpdateBundleComponents(axios);
  const { createCategory, categories } = useCategories(
    session,
    axios,
    activeStoreId,
  );
  const queryClient = useQueryClient();
  const { generate: generateContent, isGenerating: isGeneratingContent } =
    useGenerateProductContent(axios);

  const [libraryOpen, setLibraryOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const images = useProductImageEditor({
    savedImages: (bundleProduct as any)?.images ?? NO_IMAGES,
    savedDefaultIndex: (bundleProduct as any)?.defaultImageIndex ?? 0,
    maxImages: MAX_BUNDLE_IMAGES,
    storeId: activeStoreId,
    productId: bundleId,
    axios,
    onSavedImageDeleted: () =>
      queryClient.invalidateQueries({ queryKey: ["product", bundleId] }),
  });

  const form = useForm<BundleFormValues>({
    resolver: zodResolver(BundleSchema),
    defaultValues: {
      name: "",
      description: "",
      priceMode: "discount",
      discountPercent: "0",
      fixedPrice: "",
      whyYouWillLoveIt: "",
      howItFeelsAndLooks: "",
      details: "",
      categoryIds: [],
      // A new bundle goes live once its items are saved, as before;
      // Draft keeps it off the store.
      status: "active",
    },
  });

  const [components, setComponents] = useState<ComponentRow[]>([]);
  // "items": each product picked is its own item. "choice": the products
  // picked become one item, and shoppers pick one of them.
  const [pickerOpen, setPickerOpen] = useState<false | "items" | "choice">(
    false,
  );
  const [componentsError, setComponentsError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(mode === "create");
  // Option names (normalised) shoppers pick once for every item.
  const [sharedOptions, setSharedOptions] = useState<string[]>([]);
  const [openOptionsFor, setOpenOptionsFor] = useState<string | null>(null);

  const { data: itemOptions } = useBundleItemOptions(
    components.flatMap((c) =>
      c.choices ? c.choices.map((x) => x.productId) : [c.componentProductId],
    ),
    session,
    axios,
  );
  // Options two or more items have: the ones that can be shared.
  const shareable = (() => {
    const holders = new Map<string, { name: string; count: number }>();
    for (const c of components) {
      const seen = new Set<string>();
      const ids = c.choices
        ? c.choices.map((x) => x.productId)
        : [c.componentProductId];
      for (const option of ids.flatMap(
        (id) => itemOptions?.get(id)?.options ?? [],
      )) {
        const key = normaliseOptionName(option.name);
        if (seen.has(key)) continue;
        seen.add(key);
        const entry = holders.get(key) ?? { name: option.name, count: 0 };
        entry.count += 1;
        holders.set(key, entry);
      }
    }
    return [...holders.entries()]
      .filter(([, h]) => h.count >= 2)
      .map(([key, h]) => ({ key, name: h.name }));
  })();
  const priceMode = form.watch("priceMode");

  useEffect(() => {
    if (mode !== "edit" || !componentsDetail || !bundleProduct || hydrated) {
      return;
    }

    const md = (bundleProduct as any).metadata ?? {};

    form.reset({
      name: bundleProduct.name,
      description: bundleProduct.description ?? "",
      priceMode: componentsDetail.priceMode ?? "discount",
      discountPercent: String(componentsDetail.discountPercent),
      fixedPrice:
        componentsDetail.fixedPrice != null
          ? String(componentsDetail.fixedPrice)
          : "",
      whyYouWillLoveIt: md.why_you_will_love_it ?? "",
      howItFeelsAndLooks: md.how_it_feels_and_looks ?? "",
      details: md.details ?? "",
      categoryIds: (bundleProduct as any).categoryIds ?? [],
      status: bundleProduct.status ?? "draft",
    });
    setComponents(detailToRows(componentsDetail.components));
    setSharedOptions(componentsDetail.sharedOptions ?? []);
    setHydrated(true);
  }, [mode, componentsDetail, bundleProduct, hydrated, form]);

  const isSubmitting =
    isUploading ||
    createBundle.isPending ||
    updateBundle.isPending ||
    updateBundleComponents.isPending;

  const removeComponent = (key: string) => {
    setComponents((prev) => prev.filter((c) => c.key !== key));
  };

  const saved = useDone();
  const goBack = () => router.push("/products/bundles");

  const handleGenerateContent = async () => {
    if (!activeStoreId) return;
    const name = form.getValues("name");
    if (!name?.trim()) {
      toast.error("Add a bundle name first");
      return;
    }
    const categoryIds = form.getValues("categoryIds") ?? [];

    const result = await generateContent({
      storeId: activeStoreId,
      name,
      description: form.getValues("description") || undefined,
      categoryNames: categories
        .filter((c) => categoryIds.includes(c.id))
        .map((c) => c.name),
      // What's inside is what a bundle's copy is about — without it the
      // generator only has the bundle's name to go on.
      bundleItems: components
        .slice(0, MAX_GENERATE_ITEMS)
        .map(generateItemLine),
    });

    if (!result) {
      toast.error("Failed to generate bundle content");
      return;
    }
    form.setValue("description", result.description, { shouldDirty: true });
    form.setValue("details", result.details, { shouldDirty: true });
    form.setValue("howItFeelsAndLooks", result.howItFeelsAndLooks, {
      shouldDirty: true,
    });
    form.setValue("whyYouWillLoveIt", result.whyYouWillLoveIt, {
      shouldDirty: true,
    });
  };

  const handleSubmit = async (values: BundleFormValues) => {
    setFormError(null);
    setComponentsError(null);

    if (components.length < 2) {
      setComponentsError("A bundle needs at least 2 components");
      return;
    }

    const items = components.map((c) => ({
      componentProductId: c.componentProductId,
      quantity: c.quantity,
      // Kept for a choice too: the form can't set a choice's variants yet,
      // but one can have them (only 500ML of every Teatro scent), and
      // sending null on save offered every size again.
      allowedVariantIds: c.allowedVariantIds,
      choiceProductIds: c.choices ? c.choices.map((x) => x.productId) : null,
      choiceLabel: c.choices ? c.choiceLabel.trim() || null : null,
      label: c.label.trim() || null,
    }));
    const pricing = {
      priceMode: values.priceMode,
      discountPercent:
        values.priceMode === "discount" ? Number(values.discountPercent || 0) : 0,
      fixedPrice:
        values.priceMode === "fixed" ? Number(values.fixedPrice) : null,
      // Only options two or more of the current items still have.
      sharedOptions: sharedOptions.filter((key) =>
        shareable.some((o) => o.key === key),
      ),
    };

    const metadata: Record<string, string> = {
      how_it_feels_and_looks: values.howItFeelsAndLooks ?? "",
      why_you_will_love_it: values.whyYouWillLoveIt ?? "",
      details: values.details ?? "",
    };
    Object.keys(metadata).forEach((k) => {
      if (metadata[k].trim() === "") delete metadata[k];
    });

    try {
      if (!activeStoreId) {
        setFormError("Select a store first");
        return;
      }

      // Uploads new pictures first; undefined when none were added, which
      // leaves the saved set alone.
      setIsUploading(true);
      let imagesDto;
      try {
        imagesDto = await images.resolveImagesDto(values.name.trim());
      } finally {
        setIsUploading(false);
      }
      const imageFields = imagesDto
        ? { images: imagesDto, defaultImageIndex: images.defaultIndex }
        : images.defaultChanged
          ? { defaultImageIndex: images.defaultIndex }
          : {};

      if (mode === "create") {
        // Created as a draft and only made live once its items are saved:
        // a failed second step used to leave an empty bundle on the store.
        const created = await createBundle.mutateAsync({
          storeId: activeStoreId,
          productType: "bundle",
          status: "draft",
          name: values.name.trim(),
          description: values.description?.trim() || null,
          metadata,
          categoryIds: values.categoryIds ?? [],
          ...imageFields,
        });
        await updateBundleComponents.mutateAsync({
          bundleId: created.id,
          items,
          pricing,
        });
        if (values.status !== "draft") {
          // The update requires a name: without one every status change
          // was refused with a 400 and the bundle stayed a draft.
          await updateBundle.mutateAsync({
            bundleId: created.id,
            input: {
              storeId: activeStoreId,
              name: values.name.trim(),
              status: values.status,
            },
          });
        }
      } else if (bundleId) {
        await updateBundle.mutateAsync({
          bundleId,
          input: {
            storeId: activeStoreId,
            name: values.name.trim(),
            description: values.description?.trim() || null,
            metadata,
            categoryIds: values.categoryIds ?? [],
            ...imageFields,
          },
        });
        await updateBundleComponents.mutateAsync({
          bundleId,
          items,
          pricing,
        });
        // Last, so a bundle goes live only once its items and price are
        // saved — the same order as a new bundle.
        if (values.status !== bundleProduct?.status) {
          await updateBundle.mutateAsync({
            bundleId,
            input: {
              storeId: activeStoreId,
              name: values.name.trim(),
              status: values.status,
            },
          });
        }
      }
      saved.leave(() => {
        images.reset();
        goBack();
      });
    } catch (err: any) {
      // The backend's reason, e.g. which item was refused — reading
      // data.message showed only "Request failed with status code 400".
      const message = getApiErrorMessage(err, "Failed to save bundle");
      setFormError(Array.isArray(message) ? message.join(", ") : message);
    }
  };

  if (mode === "edit" && (isComponentsLoading || isProductLoading)) {
    return <Loading />;
  }

  const totalUnits = components.reduce((sum, c) => sum + c.quantity, 0);
  // A product in the bundle twice (one item per size) needs a name per item
  // to tell them apart; other items keep the product's name unless named.
  const productCounts = new Map<string, number>();
  for (const c of components) {
    if (c.choices) continue;
    productCounts.set(
      c.componentProductId,
      (productCounts.get(c.componentProductId) ?? 0) + 1,
    );
  }
  const setRowLabel = (key: string, label: string) =>
    setComponents((prev) =>
      prev.map((row) => (row.key === key ? { ...row, label } : row)),
    );

  return (
    <>
      <section className="space-y-6">
        <BackButton href="/products/bundles" label="Back to bundles" />
        <PageHeader
          title={mode === "create" ? "New bundle" : "Edit bundle"}
        >
          {mode === "edit" && (
            <ViewLiveProductButton
              storeId={activeStoreId}
              product={bundleProduct as any}
            />
          )}
        </PageHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left: bundle details */}
              <div className="space-y-6 lg:col-span-8">
                <div className="rounded-lg border p-4 space-y-4">
                  <SectionHeading>Basic information</SectionHeading>

                  <FormField
                    name="name"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required>Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Starter Kit" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Rich text, like a product's: the storefront renders the
                      description as HTML, and generated copy arrives as HTML. */}
                  <FormField
                    name="description"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <TiptapEditor
                            value={field.value ?? ""}
                            onChange={field.onChange}
                            placeholder="Describe the bundle…"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    name="priceMode"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required>Price</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex flex-col gap-2 sm:flex-row sm:gap-6"
                          >
                            <FormItem className="flex items-center gap-2 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="discount" />
                              </FormControl>
                              <FormLabel className="font-normal">
                                Discount off the picks
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center gap-2 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="fixed" />
                              </FormControl>
                              <FormLabel className="font-normal">
                                One price for the set
                              </FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {priceMode === "fixed" ? (
                    <FormField
                      name="fixedPrice"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required>Price for the set</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              {...field}
                              value={field.value ?? ""}
                            />
                          </FormControl>
                          <p className="text-xs text-muted-foreground">
                            Shoppers pay this whatever they pick.
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ) : (
                    <FormField
                      name="discountPercent"
                      control={form.control}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required>Bundle discount (%)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              {...field}
                            />
                          </FormControl>
                          <p className="text-xs text-muted-foreground">
                            The price is what the shopper&apos;s picks cost
                            separately, less this discount.
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                <div className="rounded-lg border p-4 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <SectionHeading className="flex-1">
                      Bundle details
                    </SectionHeading>
                    <GenerateProductContentButton
                      onGenerate={handleGenerateContent}
                      isGenerating={isGeneratingContent}
                    />
                  </div>

                  <FormField
                    name="whyYouWillLoveIt"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Why you will love it</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Key benefits, reasons to buy, unique selling points..."
                            value={field.value ?? ""}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            name={field.name}
                            ref={field.ref}
                            className="h-32 resize-none"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    name="howItFeelsAndLooks"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>How it feels and looks</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Write how the bundle feels, looks, fit, texture..."
                            value={field.value ?? ""}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            name={field.name}
                            ref={field.ref}
                            className="h-32 resize-none"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    name="details"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Details</FormLabel>
                        <FormControl>
                          <TiptapEditor
                            value={field.value ?? ""}
                            onChange={field.onChange}
                            placeholder="Materials, sizes, care…"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {formError && (
                  <p className="text-sm text-destructive">{formError}</p>
                )}

                {/* In the bar rather than this column: the actions apply
                    to the whole form, not just the half they sat in. */}
                <FormActionBar contentClassName="flex-wrap">
                  <Button
                    type="submit"
                    isLoading={isSubmitting}
                    busyLabel={mode === "create" ? "Creating" : "Saving"}
                    doneLabel={mode === "create" ? "Created" : "Saved"}
                    isDone={saved.isDone}
                  >
                    {mode === "create" ? "Create bundle" : "Save"}
                  </Button>
                  <ProductStatusSelect
                    value={form.watch("status")}
                    onChange={(value) =>
                      form.setValue(
                        "status",
                        value as BundleFormValues["status"],
                        { shouldDirty: true },
                      )
                    }
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={goBack}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                </FormActionBar>
              </div>

              {/* Right: components + running summary */}
              <div className="space-y-6 lg:col-span-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="mt-2 mb-1.5 inline-block">
                      Components
                      <span className="ml-1 text-red-500">*</span>
                    </Label>
                    <div className="flex gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPickerOpen("choice")}
                      >
                        Add a choice
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPickerOpen("items")}
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" />
                        Add
                      </Button>
                    </div>
                  </div>

                  {components.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-10 border border-dashed rounded-lg">
                      <Package className="w-6 h-6 text-muted-foreground/40" />
                      <p className="text-xs text-center text-muted-foreground">
                        Add at least 2 products to build this bundle. Shoppers
                        pick the colour or size of each.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-1.5">
                      {components.map((c) => (
                        <li
                          key={c.key}
                          className="space-y-2 px-3 py-2 text-sm border rounded-lg"
                        >
                          <div className="flex items-start gap-3">
                          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md border bg-muted flex items-center justify-center">
                            {c.imageUrl ? (
                              <AppImage
                                width={36}
                                height={36}
                                src={c.imageUrl}
                                alt={c.productName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="w-4 h-4 text-muted-foreground/40" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">
                              {(!c.choices && c.label.trim()) || c.productName}
                            </p>
                            {c.choices ? (
                              <>
                                <p className="text-xs text-muted-foreground">
                                  Qty {c.quantity} · Shoppers pick one of{" "}
                                  {c.choices.length}:{" "}
                                  {c.choices.map((x) => x.name).join(", ")}
                                  {c.allowedVariantIds?.length
                                    ? ` · ${c.allowedVariantIds.length} variant${c.allowedVariantIds.length === 1 ? "" : "s"} offered`
                                    : ""}
                                </p>
                                <Input
                                  value={c.choiceLabel}
                                  onChange={(e) =>
                                    setComponents((prev) =>
                                      prev.map((row) =>
                                        row.key === c.key
                                          ? { ...row, choiceLabel: e.target.value }
                                          : row,
                                      ),
                                    )
                                  }
                                  placeholder="Name the choice, e.g. Scent"
                                  aria-label="Name of the choice"
                                  className="mt-1.5 h-8 text-xs"
                                  maxLength={60}
                                />
                              </>
                            ) : (
                            <>
                            <p className="text-xs truncate text-muted-foreground">
                              {c.label.trim() ? `${c.productName} · ` : ""}
                              Qty {c.quantity} ·{" "}
                              {offeredSummary(
                                itemOptions?.get(c.componentProductId),
                                c.allowedVariantIds,
                              )}
                            </p>
                            {(c.label ||
                              (productCounts.get(c.componentProductId) ?? 0) >
                                1) && (
                              <Input
                                value={c.label}
                                onChange={(e) =>
                                  setRowLabel(c.key, e.target.value)
                                }
                                placeholder="Name this item, e.g. Bath Sheet"
                                aria-label="Name of the item"
                                className="mt-1.5 h-8 text-xs"
                                maxLength={120}
                              />
                            )}
                            </>
                            )}
                            {!c.choices &&
                              (itemOptions?.get(c.componentProductId)?.options
                              .length ?? 0) > 0 && (
                              <button
                                type="button"
                                className="mt-0.5 text-xs font-medium text-primary hover:underline"
                                onClick={() =>
                                  setOpenOptionsFor((open) =>
                                    open === c.key ? null : c.key,
                                  )
                                }
                              >
                                {openOptionsFor === c.key
                                  ? "Done"
                                  : "Choose options"}
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeComponent(c.key)}
                            className="shrink-0 text-muted-foreground hover:text-destructive"
                            aria-label="Remove component"
                          >
                            <X className="w-4 h-4" />
                          </button>
                          </div>
                          {openOptionsFor === c.key &&
                            !c.choices &&
                            itemOptions?.get(c.componentProductId) && (
                              <BundleItemOptionsPanel
                                item={itemOptions.get(c.componentProductId)!}
                                allowed={c.allowedVariantIds}
                                onChange={(allowed) =>
                                  setComponents((prev) =>
                                    prev.map((row) =>
                                      row.key === c.key
                                        ? { ...row, allowedVariantIds: allowed }
                                        : row,
                                    ),
                                  )
                                }
                              />
                            )}
                        </li>
                      ))}
                    </ul>
                  )}

                  {componentsError && (
                    <p className="text-sm text-destructive">
                      {componentsError}
                    </p>
                  )}

                  {shareable.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <Label>Same choice for every item</Label>
                      {shareable.map((option) => (
                        <label
                          key={option.key}
                          className="flex cursor-pointer items-center gap-2 text-sm"
                        >
                          <Checkbox
                            checked={sharedOptions.includes(option.key)}
                            onCheckedChange={(on) =>
                              setSharedOptions((prev) =>
                                on === true
                                  ? [...new Set([...prev, option.key])]
                                  : prev.filter((k) => k !== option.key),
                              )
                            }
                          />
                          Same {option.name} for every item
                        </label>
                      ))}
                      <p className="text-xs text-muted-foreground">
                        Shoppers pick it once for the whole bundle, so a Queen
                        sheet can&apos;t go out with a King duvet.
                      </p>
                    </div>
                  )}
                </div>

                {components.length > 0 && (
                  <div className="p-4 space-y-2 border rounded-lg bg-muted/30">
                    <p className="text-xs font-semibold tracking-wide uppercase text-muted-foreground">
                      Summary
                    </p>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Components</span>
                      <span className="font-medium">{components.length}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        Total units per bundle
                      </span>
                      <span className="font-medium">{totalUnits}</span>
                    </div>
                  </div>
                )}

                {/* The default is the bundle's photo in the cart, on
                    collection cards and in search results. */}
                <ProductImagesCard
                  images={images}
                  onOpenLibrary={() => setLibraryOpen(true)}
                />

                <div className="rounded-lg border p-4 space-y-2">
                  <SectionHeading>Categories</SectionHeading>
                  <CategoryCheckboxPicker
                    name="categoryIds"
                    onCreateCategory={async (payload, setError) => {
                      return createCategory(payload, setError);
                    }}
                  />
                </div>
              </div>
            </div>
          </form>
        </Form>
      </section>

      <MediaLibrary
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={images.addFromLibrary}
        companyId={session?.user?.companyId ?? ""}
        multiple
        accept="images"
        session={session}
      />

      <ProductPickerSheet
        storeId={activeStoreId}
        open={!!pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={
          pickerOpen === "choice" ? "Add a choice" : "Add bundle components"
        }
        description={
          pickerOpen === "choice"
            ? "Pick the products shoppers choose between for one item, e.g. every scent of a candle. Shoppers pick one when they order."
            : "Pick the products included in this bundle and how many of each. Customers choose the variant for each one at checkout. The same product can be added again, e.g. one per size."
        }
        submitLabel="Add"
        onSubmit={(picked) => {
          if (pickerOpen === "choice") {
            if (picked.length < 2) {
              toast.error("Pick two or more products for a choice");
              return;
            }
            setComponents((prev) => [
              ...prev,
              {
                key: newRowKey(),
                componentProductId: picked[0].productId,
                quantity: Math.max(1, ...picked.map((p) => p.quantity || 1)),
                productName: picked[0].productName,
                slug: picked[0].slug,
                imageUrl: picked[0].imageUrl,
                allowedVariantIds: null,
                choices: picked.map((p) => ({
                  productId: p.productId,
                  name: p.productName,
                })),
                choiceLabel: "",
                label: "",
              },
            ]);
          } else {
            setComponents((prev) => [
              ...prev,
              ...picked.map((p) => ({
                key: newRowKey(),
                componentProductId: p.productId,
                quantity: p.quantity,
                productName: p.productName,
                slug: p.slug,
                imageUrl: p.imageUrl,
                allowedVariantIds: null,
                choices: null,
                choiceLabel: "",
                label: "",
              })),
            ]);
          }
          setComponentsError(null);
          setPickerOpen(false);
        }}
      />
    </>
  );
}

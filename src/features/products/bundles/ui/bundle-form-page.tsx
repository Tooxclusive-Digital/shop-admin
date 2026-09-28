/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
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
import { FormActionBar } from "@/shared/ui/form-action-bar";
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
} from "../hooks/use-bundles";
import { useGetProduct } from "@/features/products/core/hooks/use-product";
import type { BundleComponentProduct } from "../types/bundle.type";
import { BundleSchema, type BundleFormValues } from "../schema/bundle.schema";
import { toast } from "sonner";

type ComponentRow = {
  componentProductId: string;
  quantity: number;
  productName: string;
  slug: string;
  imageUrl: string | null;
};

function detailToRows(items: BundleComponentProduct[]): ComponentRow[] {
  return items.map((i) => ({
    componentProductId: i.componentProductId,
    quantity: i.quantity,
    productName: i.productName,
    slug: i.productSlug,
    imageUrl: i.imageUrl,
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
  const { createCategory } = useCategories(session, axios, activeStoreId);

  const form = useForm<BundleFormValues>({
    resolver: zodResolver(BundleSchema),
    defaultValues: {
      name: "",
      description: "",
      discountPercent: "0",
      whyYouWillLoveIt: "",
      howItFeelsAndLooks: "",
      details: "",
      categoryIds: [],
    },
  });

  const [components, setComponents] = useState<ComponentRow[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [componentsError, setComponentsError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(mode === "create");

  useEffect(() => {
    if (mode !== "edit" || !componentsDetail || !bundleProduct || hydrated) {
      return;
    }

    const md = (bundleProduct as any).metadata ?? {};

    form.reset({
      name: bundleProduct.name,
      description: bundleProduct.description ?? "",
      discountPercent: String(componentsDetail.discountPercent),
      whyYouWillLoveIt: md.why_you_will_love_it ?? "",
      howItFeelsAndLooks: md.how_it_feels_and_looks ?? "",
      details: md.details ?? "",
      categoryIds: (bundleProduct as any).categoryIds ?? [],
    });
    setComponents(detailToRows(componentsDetail.components));
    setHydrated(true);
  }, [mode, componentsDetail, bundleProduct, hydrated, form]);

  const isSubmitting =
    createBundle.isPending ||
    updateBundle.isPending ||
    updateBundleComponents.isPending;

  const removeComponent = (productId: string) => {
    setComponents((prev) =>
      prev.filter((c) => c.componentProductId !== productId),
    );
  };

  const goBack = () => router.push("/products/bundles");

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
    }));
    const discountPercent = Number(values.discountPercent);

    const metadata: Record<string, string> = {
      how_it_feels_and_looks: values.howItFeelsAndLooks ?? "",
      why_you_will_love_it: values.whyYouWillLoveIt ?? "",
      details: values.details ?? "",
    };
    Object.keys(metadata).forEach((k) => {
      if (metadata[k].trim() === "") delete metadata[k];
    });

    try {
      if (mode === "create") {
        if (!activeStoreId) {
          setFormError("Select a store first");
          return;
        }
        const created = await createBundle.mutateAsync({
          storeId: activeStoreId,
          productType: "bundle",
          status: "active",
          name: values.name.trim(),
          description: values.description?.trim() || null,
          metadata,
          categoryIds: values.categoryIds ?? [],
        });
        await updateBundleComponents.mutateAsync({
          bundleId: created.id,
          items,
          discountPercent,
        });
        toast.success("Bundle created");
      } else if (bundleId) {
        if (!activeStoreId) {
          setFormError("Select a store first");
          return;
        }
        await updateBundle.mutateAsync({
          bundleId,
          input: {
            storeId: activeStoreId,
            name: values.name.trim(),
            description: values.description?.trim() || null,
            metadata,
            categoryIds: values.categoryIds ?? [],
          },
        });
        await updateBundleComponents.mutateAsync({
          bundleId,
          items,
          discountPercent,
        });
        toast.success("Bundle updated");
      }
      goBack();
    } catch (err: any) {
      const message = err?.response?.data?.message ?? "Failed to save bundle";
      setFormError(Array.isArray(message) ? message.join(", ") : message);
    }
  };

  if (mode === "edit" && (isComponentsLoading || isProductLoading)) {
    return <Loading />;
  }

  const totalUnits = components.reduce((sum, c) => sum + c.quantity, 0);

  return (
    <>
      <section className="space-y-6">
        <BackButton href="/products/bundles" label="Back to bundles" />
        <PageHeader
          title={mode === "create" ? "New bundle" : "Edit bundle"}
          description="Sell a curated set of products together — the customer picks their own variant for each item, with one combined price."
        />

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left: bundle details */}
              <div className="space-y-4 lg:col-span-7">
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

                <FormField
                  name="description"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea rows={3} className="resize-none" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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
                          step="1"
                          {...field}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        The bundle price is the sum of whatever variants the
                        customer picks for each component, minus this discount —
                        not a fixed price.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="rounded-lg border p-4 space-y-2">
                  <Label>Categories</Label>
                  <CategoryCheckboxPicker
                    name="categoryIds"
                    onCreateCategory={async (payload, setError) => {
                      return createCategory(payload, setError);
                    }}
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
                          placeholder="Write your post…"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {formError && (
                  <p className="text-sm text-destructive">{formError}</p>
                )}

                {/* In the bar rather than this column: the actions apply
                    to the whole form, not just the half they sat in. */}
                <FormActionBar>
                  <Button type="submit" isLoading={isSubmitting}>
                    {mode === "create" ? "Create bundle" : "Save"}
                  </Button>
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
              <div className="space-y-4 lg:col-span-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="mt-2 mb-1.5 inline-block">
                      Components
                      <span className="ml-1 text-red-500">*</span>
                    </Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPickerOpen(true)}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Add
                    </Button>
                  </div>

                  {components.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-10 border border-dashed rounded-lg">
                      <Package className="w-6 h-6 text-muted-foreground/40" />
                      <p className="text-xs text-center text-muted-foreground">
                        Add at least 2 products to build this bundle. Customers
                        pick the variant for each on the storefront.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-1.5">
                      {components.map((c) => (
                        <li
                          key={c.componentProductId}
                          className="flex items-center gap-3 px-3 py-2 text-sm border rounded-lg"
                        >
                          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md border bg-muted flex items-center justify-center">
                            {c.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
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
                              {c.productName}
                            </p>
                            <p className="text-xs truncate text-muted-foreground">
                              {c.slug} · Qty {c.quantity}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              removeComponent(c.componentProductId)
                            }
                            className="shrink-0 text-muted-foreground hover:text-destructive"
                            aria-label="Remove component"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {componentsError && (
                    <p className="text-sm text-destructive">
                      {componentsError}
                    </p>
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
              </div>
            </div>
          </form>
        </Form>
      </section>

      <ProductPickerSheet
        storeId={activeStoreId}
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Add bundle components"
        description="Pick the products included in this bundle and how many of each. Customers choose the variant for each one at checkout."
        submitLabel="Add"
        excludeIds={components.map((c) => c.componentProductId)}
        onSubmit={(picked) => {
          setComponents((prev) => {
            const next = [...prev];
            for (const p of picked) {
              next.push({
                componentProductId: p.productId,
                quantity: p.quantity,
                productName: p.productName,
                slug: p.slug,
                imageUrl: p.imageUrl,
              });
            }
            return next;
          });
          setComponentsError(null);
          setPickerOpen(false);
        }}
      />
    </>
  );
}

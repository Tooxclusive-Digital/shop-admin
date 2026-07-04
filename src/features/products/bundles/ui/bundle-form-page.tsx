/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import PageHeader from "@/shared/ui/page-header";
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
import { Package, Plus, X } from "lucide-react";
import { VariantPickerSheet } from "@/shared/ui/variant-picker-sheet";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  useCreateBundle,
  useGetBundleDetail,
  useUpdateBundle,
  useUpdateBundleItems,
} from "../hooks/use-bundles";
import type { BundleComponent } from "../types/bundle.type";
import { BundleSchema, type BundleFormValues } from "../schema/bundle.schema";
import { toast } from "sonner";

const ngn = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

type ComponentRow = {
  componentVariantId: string;
  quantity: number;
  productName: string;
  variantTitle: string | null;
  sku: string | null;
  unitPrice: number | null;
};

function detailToRows(items: BundleComponent[]): ComponentRow[] {
  return items.map((i) => ({
    componentVariantId: i.componentVariantId,
    quantity: i.quantity,
    productName: i.productName,
    variantTitle: i.variantTitle,
    sku: i.sku,
    unitPrice: i.regularPrice != null ? Number(i.regularPrice) : null,
  }));
}

export function BundleFormPage({ bundleId }: { bundleId?: string }) {
  const router = useRouter();
  const { activeStoreId } = useStoreScope();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const mode = bundleId ? "edit" : "create";

  const { data: bundle, isLoading: isBundleLoading } = useGetBundleDetail(
    bundleId ?? null,
    session,
    axios,
  );

  const createBundle = useCreateBundle(axios);
  const updateBundle = useUpdateBundle(axios);
  const updateBundleItems = useUpdateBundleItems(axios);

  const form = useForm<BundleFormValues>({
    resolver: zodResolver(BundleSchema),
    defaultValues: {
      name: "",
      description: "",
      regularPrice: "",
      salePrice: "",
      sku: "",
    },
  });

  const [components, setComponents] = useState<ComponentRow[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [componentsError, setComponentsError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(mode === "create");

  useEffect(() => {
    if (mode !== "edit" || !bundle || hydrated) return;

    form.reset({
      name: bundle.name,
      description: bundle.description ?? "",
      regularPrice: bundle.regularPrice ?? "",
      salePrice: bundle.salePrice ?? "",
      sku: bundle.sku ?? "",
    });
    setComponents(detailToRows(bundle.bundleItems));
    setHydrated(true);
  }, [mode, bundle, hydrated, form]);

  const isSubmitting =
    createBundle.isPending ||
    updateBundle.isPending ||
    updateBundleItems.isPending;

  const componentsTotal = components.reduce(
    (sum, c) => sum + (c.unitPrice ?? 0) * c.quantity,
    0,
  );
  const hasAllComponentPrices =
    components.length > 0 && components.every((c) => c.unitPrice != null);

  const removeComponent = (variantId: string) => {
    setComponents((prev) =>
      prev.filter((c) => c.componentVariantId !== variantId),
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

    const bundleItems = components.map((c) => ({
      componentVariantId: c.componentVariantId,
      quantity: c.quantity,
    }));

    try {
      if (mode === "create") {
        if (!activeStoreId) {
          setFormError("Select a store first");
          return;
        }
        await createBundle.mutateAsync({
          storeId: activeStoreId,
          productType: "bundle",
          status: "active",
          name: values.name.trim(),
          description: values.description?.trim() || null,
          sku: values.sku?.trim() || undefined,
          regularPrice: values.regularPrice.trim(),
          salePrice: values.salePrice?.trim() || undefined,
          bundleItems,
        });
        toast.success("Bundle created");
      } else if (bundleId) {
        await updateBundle.mutateAsync({
          bundleId,
          input: {
            name: values.name.trim(),
            description: values.description?.trim() || null,
            sku: values.sku?.trim() || undefined,
            regularPrice: values.regularPrice.trim(),
            salePrice: values.salePrice?.trim() || undefined,
          },
        });
        await updateBundleItems.mutateAsync({ bundleId, items: bundleItems });
        toast.success("Bundle updated");
      }
      goBack();
    } catch (err: any) {
      const message = err?.response?.data?.message ?? "Failed to save bundle";
      setFormError(Array.isArray(message) ? message.join(", ") : message);
    }
  };

  const regularPriceValue = useWatch({
    control: form.control,
    name: "regularPrice",
  });

  if (mode === "edit" && isBundleLoading) return <Loading />;

  const totalUnits = components.reduce((sum, c) => sum + c.quantity, 0);
  const bundlePriceNumber = Number(regularPriceValue);
  const savings =
    hasAllComponentPrices &&
    regularPriceValue?.trim() &&
    !Number.isNaN(bundlePriceNumber)
      ? componentsTotal - bundlePriceNumber
      : null;

  return (
    <>
      <section className="space-y-6">
        <PageHeader
          title={mode === "create" ? "New bundle" : "Edit bundle"}
          description="Sell a fixed set of products together at one price. Stock is drawn from each component's real inventory."
        />

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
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

                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    name="regularPrice"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required>Bundle price</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" step="0.01" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    name="salePrice"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sale price</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" step="0.01" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  name="sku"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SKU</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Auto-generated if left blank"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {formError && (
                  <p className="text-sm text-destructive">{formError}</p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="clean"
                    onClick={goBack}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" isLoading={isSubmitting}>
                    {mode === "create" ? "Create bundle" : "Save"}
                  </Button>
                </div>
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
                        Add at least 2 products to build this bundle
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-1.5">
                      {components.map((c) => (
                        <li
                          key={c.componentVariantId}
                          className="flex items-center justify-between gap-3 px-3 py-2 text-sm border rounded-lg"
                        >
                          <div className="min-w-0">
                            <p className="font-medium truncate">
                              {c.productName}
                            </p>
                            <p className="text-xs truncate text-muted-foreground">
                              {c.variantTitle ? `${c.variantTitle} · ` : ""}
                              {c.sku ?? "—"} · Qty {c.quantity}
                              {c.unitPrice != null &&
                                ` · ${ngn.format(c.unitPrice)} each`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeComponent(c.componentVariantId)}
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
                      <span className="text-muted-foreground">
                        Components
                      </span>
                      <span className="font-medium">{components.length}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        Total units
                      </span>
                      <span className="font-medium">{totalUnits}</span>
                    </div>
                    {hasAllComponentPrices && (
                      <div className="flex items-center justify-between pt-2 text-sm border-t">
                        <span className="text-muted-foreground">
                          Combined value
                        </span>
                        <span className="font-semibold">
                          {ngn.format(componentsTotal)}
                        </span>
                      </div>
                    )}
                    {savings != null && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          {savings >= 0 ? "Customer saves" : "Above full price"}
                        </span>
                        <span
                          className={
                            savings >= 0
                              ? "font-semibold text-green-600"
                              : "font-semibold text-destructive"
                          }
                        >
                          {ngn.format(Math.abs(savings))}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </form>
        </Form>
      </section>

      <VariantPickerSheet
        storeId={activeStoreId}
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Add bundle components"
        description="Pick the products included in this bundle and how many of each."
        submitLabel="Add"
        onSubmit={(picked) => {
          setComponents((prev) => {
            const byId = new Map(prev.map((c) => [c.componentVariantId, c]));
            const next = [...prev];

            for (const p of picked) {
              if (byId.has(p.variantId)) continue;
              next.push({
                componentVariantId: p.variantId,
                quantity: p.quantity,
                productName: p.productName ?? "Product",
                variantTitle: p.title ?? null,
                sku: p.sku ?? null,
                unitPrice: p.unitPrice ?? null,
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

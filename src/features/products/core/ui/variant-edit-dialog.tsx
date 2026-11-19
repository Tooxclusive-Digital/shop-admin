/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { ProductVariant } from "../api/product-variants.api";
import Image from "next/image";
import {
  VariantDetailsSchema,
  VariantDetailsValues,
} from "../schema/variant.schema";
import { toStrOrEmpty } from "@/shared/utils/number-to-string";
import { DimensionUnitSelect } from "./dimension-unit-select";
import {
  DEFAULT_DIMENSION_UNIT,
  asDimensionUnit,
} from "../config/dimension-units";
import { useProductVariants } from "../hooks/use-product-variants";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGenerateBarcodeForVariant } from "../../barcodes/hooks/use-barcodes";
import { Barcode, Loader2 } from "lucide-react";
import { toast } from "sonner";

/** A labelled group. The dialog was a flat wall of inputs; headings give
 *  the eye somewhere to land and make the pricing/inventory/dimensions
 *  split visible rather than implied by spacing alone. */
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="space-y-0.5">
        <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function VariantEditDialog({
  open,
  variant,
  productId,
  onClose,
}: {
  open: boolean;
  variant: ProductVariant | null;
  productId: string;
  onClose: () => void;
}) {
  const { activeStoreId } = useStoreScope();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { variants, updateVariant } = useProductVariants(productId);
  const generateBarcode = useGenerateBarcodeForVariant();

  // The `variant` prop is a snapshot taken when the row was clicked, so
  // assigning a photo updated the server and the cache but left this
  // dialog rendering the old value — the ring never moved to the image
  // just picked. Read the live row from the variants query instead, and
  // fall back to the prop while that query is still loading.
  const liveVariant =
    (variants ?? []).find((v) => v.id === variant?.id) ?? variant;

  const form = useForm<VariantDetailsValues>({
    resolver: zodResolver(VariantDetailsSchema),
    defaultValues: {
      title: "",
      sku: "",
      barcode: "",
      weight: "",
      length: "",
      width: "",
      height: "",
      dimensionUnit: DEFAULT_DIMENSION_UNIT,
    },
    mode: "onChange",
  });

  useEffect(() => {
    if (!variant) return;

    const anyVar: any = variant;

    form.reset({
      title: toStrOrEmpty(variant.title),
      sku: toStrOrEmpty(variant.sku),
      barcode: toStrOrEmpty(variant.barcode),
      weight: toStrOrEmpty(anyVar?.weight),
      length: toStrOrEmpty(anyVar?.length),
      width: toStrOrEmpty(anyVar?.width),
      height: toStrOrEmpty(anyVar?.height),
      dimensionUnit: asDimensionUnit(anyVar?.dimensionUnit),
    });

    setSubmitError(null);
  }, [variant, open]);

  // Weight is always kg; the sizes are in the unit picked under them.
  const unit = asDimensionUnit(form.watch("dimensionUnit"));

  const submit = async (values: VariantDetailsValues) => {
    if (!variant) return;
    setSubmitError(null);

    try {
      const payload: any = {
        storeId: activeStoreId,
        title: values.title ?? null,
        sku: values.sku?.trim() ? values.sku.trim() : null,
        barcode: values.barcode?.trim() ? values.barcode.trim() : null,

        weight: values.weight?.trim() ? values.weight.trim() : null,
        length: values.length?.trim() ? values.length.trim() : null,
        width: values.width?.trim() ? values.width.trim() : null,
        height: values.height?.trim() ? values.height.trim() : null,
        dimensionUnit: asDimensionUnit(values.dimensionUnit),
      };

      await updateVariant.mutateAsync({
        variantId: variant.id,
        payload,
      });

      onClose();
    } catch (e: any) {
      setSubmitError(e?.message ?? "Failed to update variant");
    }
  };

  const handleGenerateBarcode = async () => {
    if (!variant) return;
    try {
      const result = await generateBarcode.mutateAsync({
        variantId: variant.id,
      });
      form.setValue("barcode", result.barcode, { shouldDirty: true });
      toast.success("Barcode generated");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to generate barcode");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? onClose() : null)}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-xl tracking-tight">
            Edit variant
          </DialogTitle>
          {/* Which variant, not just "a variant" — this dialog opens from
              a row in a long list and the title alone did not say. */}
          <DialogDescription>
            {variant?.title?.trim()
              ? variant.title
              : [variant?.option1, variant?.option2, variant?.option3]
                  .filter(Boolean)
                  .join(" / ") || "Update this variant's details."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)}>
            {/* The body scrolls, not the dialog: four sections overflow a
                laptop screen and the save button must stay reachable.
                -mx-1 px-1 gives focus rings room, since a scroll container
                clips anything drawn outside its children. */}
            <div className="-mx-1 max-h-[70vh] space-y-6 overflow-y-auto px-1 py-1">
              {/* Photo picker — full width, up top. Variants pick a photo
                from the product's gallery, they never upload their own. */}
              <Section title="Identity">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Optional"
                            value={field.value ?? ""}
                            onChange={field.onChange}
                            disabled
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="sku"
                    render={({ field }) => (
                      <FormItem className="col-span-1">
                        <FormLabel>SKU</FormLabel>
                        <FormControl>
                          <Input
                            value={field.value ?? ""}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="barcode"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Barcode</FormLabel>
                        <FormControl>
                          <div className="flex gap-2">
                            <Input
                              placeholder="Optional"
                              value={field.value ?? ""}
                              onChange={field.onChange}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="shrink-0"
                              onClick={handleGenerateBarcode}
                              disabled={generateBarcode.isPending}
                              title="Generate barcode"
                            >
                              {generateBarcode.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Barcode className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                        {/* Show barcode image if variant already has one */}
                        {(liveVariant as any)?.barcodeImageUrl && (
                          <div className="mt-2 p-2 border rounded-md bg-card inline-block">
                            <Image
                              src={(liveVariant as any).barcodeImageUrl}
                              alt={field.value ?? "barcode"}
                              width={140}
                              height={48}
                              className="object-contain"
                            />
                          </div>
                        )}
                      </FormItem>
                    )}
                  />
                </div>
              </Section>

              <Section
                title="Dimensions"
                description="Weight is in kg. Sizes are in the unit you pick, which quotes print after them."
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <FormField
                    control={form.control}
                    name="weight"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weight</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="decimal"
                            rightIcon={<span className="text-sm">kg</span>}
                            value={field.value ?? ""}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="length"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Length</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="decimal"
                            rightIcon={<span className="text-sm">{unit}</span>}
                            value={field.value ?? ""}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="width"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Width</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="decimal"
                            rightIcon={<span className="text-sm">{unit}</span>}
                            value={field.value ?? ""}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="height"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Height</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="decimal"
                            rightIcon={<span className="text-sm">{unit}</span>}
                            value={field.value ?? ""}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="dimensionUnit"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-3 space-y-0">
                      <FormLabel className="shrink-0">Size unit</FormLabel>
                      <DimensionUnitSelect
                        value={field.value}
                        onChange={field.onChange}
                      />
                    </FormItem>
                  )}
                />
              </Section>

              {submitError ? (
                <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                  {submitError}
                </div>
              ) : null}
            </div>

            <DialogFooter className="mt-6 gap-2 border-t pt-4 sm:justify-end">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  form.formState.isSubmitting || updateVariant.isPending
                }
              >
                {form.formState.isSubmitting || updateVariant.isPending
                  ? "Saving..."
                  : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

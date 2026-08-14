/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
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
import { cn } from "@/lib/utils";
import { VariantFormValues, VariantSchema } from "../schema/variant.schema";
import {
  numToStr,
  toStrOrEmpty,
  toStrOrZero,
} from "@/shared/utils/number-to-string";
import { useProductVariants } from "../hooks/use-product-variants";
import { useProductImages } from "../hooks/use-product-images";
import { Check } from "lucide-react";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGenerateBarcodeForVariant } from "../../barcodes/hooks/use-barcodes";
import { Barcode, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useFormatMoney } from "@/shared/utils/format-money";

function pricePrefixProps() {
  return {
    inputMode: "decimal" as const,
    placeholder: "0",
  };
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
  const { symbol } = useFormatMoney();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { updateVariant } = useProductVariants(productId);
  const { images: galleryImages, isLoading: galleryLoading } =
    useProductImages(productId);
  const generateBarcode = useGenerateBarcodeForVariant();
  const [assigningImageId, setAssigningImageId] = useState<string | null>(
    null,
  );

  const currentImageId = (variant as any)?.image?.id ?? null;

  const pickFromGallery = async (imageId: string) => {
    if (!variant) return;
    setSubmitError(null);
    setAssigningImageId(imageId);
    try {
      await updateVariant.mutateAsync({
        variantId: variant.id,
        payload: { existingImageId: imageId },
      });
      toast.success("Photo assigned");
    } catch (e: any) {
      setSubmitError(e?.message ?? "Could not assign that photo");
    } finally {
      setAssigningImageId(null);
    }
  };

  const form = useForm<VariantFormValues>({
    resolver: zodResolver(VariantSchema),
    defaultValues: {
      title: "",
      sku: "",
      barcode: "",
      base64Image: "",
      regularPrice: "0",
      salePrice: "",
      weight: "",
      length: "",
      width: "",
      height: "",
      stockQuantity: "",
      lowStockThreshold: "",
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
      base64Image: "",
      regularPrice: toStrOrZero((variant as any).regularPrice),
      salePrice: toStrOrEmpty((variant as any).salePrice),
      weight: toStrOrEmpty(anyVar?.weight),
      length: toStrOrEmpty(anyVar?.length),
      width: toStrOrEmpty(anyVar?.width),
      height: toStrOrEmpty(anyVar?.height),
      stockQuantity: numToStr(anyVar?.inventory?.stockQuantity),
      lowStockThreshold: numToStr(anyVar?.inventory?.lowStockThreshold),
    });

    setSubmitError(null);
  }, [variant, open]);

  const submit = async (values: VariantFormValues) => {
    if (!variant) return;
    setSubmitError(null);

    const removeSalePrice = !values.salePrice?.trim();

    try {
      const payload: any = {
        storeId: activeStoreId,
        title: values.title ?? null,
        sku: values.sku?.trim() ? values.sku.trim() : null,
        barcode: values.barcode?.trim() ? values.barcode.trim() : null,

        regularPrice: values.regularPrice,
        salePrice: values.salePrice?.trim() ? values.salePrice.trim() : null,

        weight: values.weight?.trim() ? values.weight.trim() : null,
        length: values.length?.trim() ? values.length.trim() : null,
        width: values.width?.trim() ? values.width.trim() : null,
        height: values.height?.trim() ? values.height.trim() : null,

        stockQuantity: values.stockQuantity?.trim() || null,
        safetyStock: values.lowStockThreshold?.trim() || null,
        removeSalePrice: removeSalePrice,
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
      <DialogContent className="sm:max-w-[920px]">
        <DialogHeader>
          <DialogTitle>Edit variant</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* LEFT: gallery picker only — variants pick a photo from the
                  product's gallery, they never upload their own. */}
              <div className="md:col-span-1 space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Choose from this product&apos;s photos
                </p>

                {galleryImages.length > 0 ? (
                  <div className="grid grid-cols-4 gap-1.5">
                    {galleryImages.map((img) => {
                      const isSelected = currentImageId === img.id;
                      const isAssigning = assigningImageId === img.id;
                      return (
                        <button
                          key={img.id}
                          type="button"
                          disabled={updateVariant.isPending}
                          onClick={() => pickFromGallery(img.id)}
                          className={cn(
                            "relative aspect-square overflow-hidden rounded-md border-2",
                            isSelected
                              ? "border-primary"
                              : "border-transparent hover:border-muted-foreground/40",
                          )}
                        >
                          <Image
                            src={img.url}
                            alt={img.altText ?? "Product photo"}
                            fill
                            className="object-cover"
                          />
                          {isSelected ? (
                            <span className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          ) : null}
                          {isAssigning ? (
                            <span className="absolute inset-0 flex items-center justify-center bg-background/70">
                              <Loader2 className="h-4 w-4 animate-spin" />
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                ) : galleryLoading ? (
                  <p className="text-xs text-muted-foreground">
                    Loading product photos…
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No photos on this product yet — add one from the Photos
                    section above, then come back to assign it here.
                  </p>
                )}
              </div>

              {/* RIGHT: form */}
              <div className="md:col-span-2 space-y-4">
                {/* Title + SKU + Barcode (2-col on mobile) */}
                <div className="grid grid-cols-2 md:grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem className="col-span-2 md:col-span-2">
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
                  {/* Replace the barcode FormField with this: */}
                  <FormField
                    control={form.control}
                    name="barcode"
                    render={({ field }) => (
                      <FormItem className="col-span-1">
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
                        {(variant as any)?.barcodeImageUrl && (
                          <div className="mt-2 p-2 border rounded-md bg-white inline-block">
                            <Image
                              src={(variant as any).barcodeImageUrl}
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

                {/* PRICING (2-col on mobile) */}
                <div className="grid grid-cols-2 md:grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="regularPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {symbol()} Regular price
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...pricePrefixProps()}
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
                    name="salePrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {symbol()} Sale price
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...pricePrefixProps()}
                            placeholder="Optional"
                            value={field.value ?? ""}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* INVENTORY (2-col on mobile) */}
                <div className="grid grid-cols-2 md:grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="stockQuantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Stock quantity</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="numeric"
                            placeholder="0"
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
                    name="lowStockThreshold"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Low stock threshold</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="numeric"
                            placeholder="e.g. 5"
                            value={field.value ?? ""}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* DIMENSIONS: 3-col on mobile, 2-col on desktop */}
                <div className="grid grid-cols-4 md:grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="weight"
                    render={({ field }) => (
                      <FormItem className="col-span-1">
                        <FormLabel>Weight</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="decimal"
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
                      <FormItem className="col-span-1">
                        <FormLabel>Length</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="decimal"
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
                      <FormItem className="col-span-1">
                        <FormLabel>Width</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="decimal"
                            value={field.value ?? ""}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Height: on mobile, take full row (optional). Remove col-span-3 if you want it 3-wide too */}
                  <FormField
                    control={form.control}
                    name="height"
                    render={({ field }) => (
                      <FormItem className="md:col-span-1">
                        <FormLabel>Height</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="decimal"
                            value={field.value ?? ""}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            {submitError ? (
              <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                {submitError}
              </div>
            ) : null}

            <DialogFooter className="grid grid-cols-2">
              <Button type="button" variant="clean" onClick={onClose}>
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

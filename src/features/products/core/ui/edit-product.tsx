/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { SubmitHandler, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { Switch } from "@/shared/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { CreateProductSchema } from "../schema/create-product.schema";
import { STATUS_LABEL, type CreateProductPayload } from "../types/product.type";
import { SectionHeading } from "@/shared/ui/section-heading";
import { useSession } from "next-auth/react";
import { CategoryCheckboxPicker } from "@/features/products/categories/ui/category-checkbox-picker";
import { ProductUpsellCrossSellLinks } from "./product-upsell-cross-sell-link";
import Loading from "@/shared/ui/loading";
import { useGetProduct } from "../hooks/use-product";
import PageHeader from "@/shared/ui/page-header";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import { useDropzone } from "react-dropzone";
import { Image as ImageIcon, UploadCloud, UserIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { TiptapEditor } from "@/shared/ui/tiptap-editor";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useLiveStoreUrl } from "@/features/online-store/customiser/hooks/use-live-store-url";
import { ExternalLink } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import {
  MediaLibrary,
  type MediaItem,
} from "@/features/content/files/ui/media-library";
import { useGenerateSeo } from "@/features/seo/hooks/use-generate-seo";
import { useGenerateProductContent } from "../hooks/use-generate-product-content";
import { GenerateProductContentButton } from "./generate-product-content-button";
import { GenerateSeoButton } from "@/features/seo/ui/generate-seo-button";
import { toast } from "sonner";
import {
  PresignedUpload,
  sanitizeFileName,
  uploadToS3Put,
} from "@/lib/s3-upload";

type Props = {
  productId: string;
};

type FormValues = any;
const emptyLinks = { related: [], upsell: [], cross_sell: [] };

type LocalImage = {
  /** Present for freshly-dropped files; absent for library picks. */
  file?: File;
  previewUrl: string;
  /** Present when the image was picked from the media library. */
  library?: {
    id: string;
    source: "media" | "product-image";
    fileName: string;
    mimeType: string;
  };
};

const MAX_SIMPLE_IMAGES = 9;
// Variable products need enough gallery headroom for one photo per
// color/variant combination — variants pick from this gallery rather
// than uploading their own photo, so 3 was too small for anything with
// more than 3 colors.
const MAX_VARIABLE_IMAGES = 25;

export function EditProduct({ productId }: Props) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { activeStoreId } = useStoreScope();
  const { data: session, status } = useSession();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { data: product, isLoading } = useGetProduct(productId, session);
  const { url: liveStoreUrl } = useLiveStoreUrl(activeStoreId);
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const { createCategory, categories } = useCategories(
    session,
    axios,
    activeStoreId,
  );
  const { generate: generateSeo, isGenerating: isGeneratingSeo } =
    useGenerateSeo(axios);
  const { generate: generateProductContent, isGenerating: isGeneratingContent } =
    useGenerateProductContent(axios);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingImageId, setDeletingImageId] = useState<string | null>(null);

  // new images only (local)
  const [localImages, setLocalImages] = useState<LocalImage[]>([]);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const addFromLibrary = (items: MediaItem[]) => {
    setLocalImages((prev) => {
      const savedCount = ((product as any)?.images ?? []).length;
      const remaining = maxImages - savedCount - prev.length;
      const picked = items.slice(0, remaining).map((item) => ({
        previewUrl: item.url,
        library: {
          id: item.id,
          source: item.source ?? ("media" as const),
          fileName: item.fileName,
          mimeType: item.mimeType,
        },
      }));
      return [...prev, ...picked];
    });
  };

  const defaultValues = useMemo(
    () => ({
      name: "",
      description: "",
      status: "draft",
      productType: "variable",
      categoryIds: [],
      channels: ["storefront", "pos"],
      links: emptyLinks,
      seoTitle: "",
      seoDescription: "",
      howItFeelsAndLooks: "",
      whyYouWillLoveIt: "",
      details: "",
      images: [],
      defaultImageIndex: 0,
      moq: 0,
    }),
    [],
  );

  const form = useForm<FormValues>({
    resolver: zodResolver(CreateProductSchema),
    defaultValues,
    mode: "onSubmit",
  });

  const watchedProductType =
    useWatch({ control: form.control, name: "productType" }) ?? "variable";

  // Self-heal: productType has occasionally been observed going empty in
  // form state (not just at render) after a reset/revisit race — `??`
  // above only catches null/undefined, not "". Whenever that happens,
  // restore the real value from the fetched product so both the Select's
  // display AND the actual submitted payload stay correct, not just one
  // or the other.
  useEffect(() => {
    if (watchedProductType) return;
    const real = (product as any)?.productType;
    if (real) {
      form.setValue("productType", real, { shouldDirty: false });
    }
  }, [watchedProductType, product, form]);

  const maxImages = useMemo(
    () =>
      watchedProductType === "variable"
        ? MAX_VARIABLE_IMAGES
        : MAX_SIMPLE_IMAGES,
    [watchedProductType],
  );

  // cleanup object URLs
  useEffect(() => {
    return () => {
      localImages.forEach((i) => i.file && URL.revokeObjectURL(i.previewUrl));
    };
  }, [localImages]);

  // hydrate form when product loads
  useEffect(() => {
    if (!product) return;

    const md = (product as any).metadata ?? {};
    const toStr = (v: unknown) => (v != null ? String(v) : "");

    form.reset(
      {
        name: (product as any).name ?? "",
        description: (product as any).description ?? "",
        status: (product as any).status ?? "draft",
        productType: (product as any).productType ?? "variable",
        categoryIds: (product as any).categoryIds ?? [],
        // Only fall back to "every channel" when the field is genuinely
        // absent (old cached response, etc) — an empty array is a real,
        // intentional saved state (product hidden everywhere) and must
        // not be silently reverted back to both channels on.
        channels: (product as any).channels ?? ["storefront", "pos"],
        links: (product as any).links ?? emptyLinks,
        seoTitle: (product as any).seoTitle ?? "",
        seoDescription: (product as any).seoDescription ?? "",
        howItFeelsAndLooks: md.how_it_feels_and_looks ?? "",
        whyYouWillLoveIt: md.why_you_will_love_it ?? "",
        details: md.details ?? "",
        images: [],
        defaultImageIndex: Math.max(
          0,
          ((product as any)?.images ?? []).findIndex(
            (img: any) => img.id === (product as any)?.defaultImageId,
          ),
        ),
        moq: (product as any).moq ?? "",

        // ✅ simple product fields
        sku: (product as any).sku ?? "",
        barcode: (product as any).barcode ?? "",
        regularPrice: toStr((product as any).regularPrice),
        salePrice: toStr((product as any).salePrice),
        stockQuantity: toStr((product as any).stockQuantity),
        lowStockThreshold: toStr((product as any).lowStockThreshold),
        weight: toStr((product as any).weight),
        length: toStr((product as any).length),
        width: toStr((product as any).width),
        height: toStr((product as any).height),
      },
      { keepValues: false }, // 👈 forces useWatch to pick up productType change
    );

    // Defensive: the type Select occasionally rendered empty after reset —
    // if the field somehow lost its value, restore it from the product.
    if (!form.getValues("productType")) {
      form.setValue(
        "productType",
        ((product as any).productType ?? "variable") as any,
        { shouldDirty: false },
      );
    }

    setLocalImages((prev) => {
      prev.forEach((i) => i.file && URL.revokeObjectURL(i.previewUrl));
      return [];
    });
  }, [product, form]);

  // enforce limit when type changes
  useEffect(() => {
    if (localImages.length > maxImages) {
      const trimmed = localImages.slice(0, maxImages);
      localImages
        .slice(maxImages)
        .forEach((i) => i.file && URL.revokeObjectURL(i.previewUrl));
      setLocalImages(trimmed);
      form.setValue("defaultImageIndex", 0, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
    if (watchedProductType === "variable") {
      form.setValue("defaultImageIndex", 0, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }, [maxImages, localImages, form, watchedProductType]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (!acceptedFiles?.length) return;

      const savedCount = ((product as any)?.images ?? []).length;
      const remaining = maxImages - savedCount - localImages.length;
      if (remaining <= 0) return;

      const nextFiles = acceptedFiles.slice(0, remaining);
      const newOnes = nextFiles.map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
      }));

      setLocalImages((prev) => [...prev, ...newOnes].slice(0, maxImages));
    },
    [localImages.length, maxImages, product],
  );

  const removeImage = useCallback(
    (index: number) => {
      setLocalImages((prev) => {
        const next = prev.filter((_, i) => i !== index);
        const removed = prev[index];
        if (removed?.file) URL.revokeObjectURL(removed.previewUrl);
        form.setValue("defaultImageIndex", 0, {
          shouldDirty: true,
          shouldValidate: true,
        });
        return next;
      });
    },
    [form],
  );

  const setDefaultImageIndex = useCallback(
    (index: number) => {
      form.setValue(
        "defaultImageIndex",
        watchedProductType === "variable" ? 0 : index,
        { shouldDirty: true, shouldValidate: true },
      );
    },
    [form, watchedProductType],
  );

  const deleteSavedImage = useCallback(
    async (imageId: string) => {
      setDeletingImageId(imageId);
      try {
        await axios.delete(`/api/product-images/${imageId}`);
        await queryClient.invalidateQueries({ queryKey: ["product", productId] });
        form.setValue("defaultImageIndex", 0, { shouldDirty: true });
      } catch (e: any) {
        setSubmitError(e?.response?.data?.message ?? e?.message ?? "Failed to delete image");
      } finally {
        setDeletingImageId(null);
      }
    },
    [axios, queryClient, productId, form],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [] },
    multiple: maxImages > 1,
    maxFiles: maxImages,
  });

  const updateProduct = useUpdateMutation({
    endpoint: `/api/catalog/products/${productId}`,
    successMessage: "Product updated successfully",
    refetchKey: "product products",
  });

  async function presignUploads(files: File[]) {
    const payload = {
      count: files.length,
      files: files.map((f) => ({
        fileName: sanitizeFileName(f.name || `upload-${Date.now()}`),
        mimeType: f.type || "image/jpeg",
      })),
      storeId: activeStoreId,
      productId,
    };

    const res = await fetch("/api/uploads/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error("Failed to create upload URLs");
    const data = (await res.json()) as { uploads: PresignedUpload[] };
    return data.uploads;
  }

  const buildPayload = (
    values: any,
    imagesDto?: any[],
  ): CreateProductPayload => {
    const md: Record<string, any> = {
      how_it_feels_and_looks: values.howItFeelsAndLooks ?? "",
      why_you_will_love_it: values.whyYouWillLoveIt ?? "",
      details: values.details ?? "",
    };

    Object.keys(md).forEach((k) => {
      if (typeof md[k] === "string" && md[k].trim() === "") delete md[k];
    });
    const isSimple = (values.productType ?? "variable") === "simple";
    return {
      storeId: activeStoreId,
      name: values.name,
      description: values.description ?? null,
      status: values.status,
      productType: values.productType as any,
      seoTitle: values.seoTitle ?? null,
      seoDescription: values.seoDescription ?? null,
      categoryIds: values.categoryIds ?? [],
      channels: values.channels ?? ["storefront", "pos"],
      links: values.links ?? emptyLinks,
      metadata: md,
      moq: values.moq ?? "",
      // ✅ only send if replacing images (user selected new ones)
      images: imagesDto,
      // defaultImageIndex is a COMBINED index (saved images first, then new
      // ones) — matching exactly the order the images array is submitted in.
      defaultImageIndex:
        (values.productType ?? "variable") === "variable"
          ? 0
          : typeof values.defaultImageIndex === "number"
            ? values.defaultImageIndex
            : 0,

      ...(isSimple
        ? {
            sku: values.sku?.trim() ? values.sku.trim() : null,
            barcode: values.barcode?.trim() ? values.barcode.trim() : null,

            regularPrice: values.regularPrice ?? "0",
            salePrice: values.salePrice?.trim()
              ? values.salePrice.trim()
              : null,

            stockQuantity: values.stockQuantity?.trim() || null,
            lowStockThreshold: values.lowStockThreshold?.trim() || null,

            weight: values.weight?.trim() || null,
            length: values.length?.trim() || null,
            width: values.width?.trim() || null,
            height: values.height?.trim() || null,
          }
        : {}),
    };
  };

  const handleGenerateSeo = async () => {
    if (!activeStoreId) return;
    const name = form.getValues("name");
    const description = form.getValues("description");

    if (!name?.trim()) {
      toast.error("Add a product name first");
      return;
    }

    const result = await generateSeo({
      entityType: "product",
      storeId: activeStoreId,
      name,
      description: description ?? undefined,
    });

    if (result) {
      form.setValue("seoTitle", result.seoTitle, { shouldDirty: true });
      form.setValue("seoDescription", result.seoDescription, {
        shouldDirty: true,
      });
    } else {
      toast.error("Failed to generate SEO copy");
    }
  };

  const handleGenerateContent = async () => {
    if (!activeStoreId) return;
    const name = form.getValues("name");
    const description = form.getValues("description");
    const categoryIds: string[] = form.getValues("categoryIds") ?? [];
    const categoryNames = categories
      .filter((c) => categoryIds.includes(c.id))
      .map((c) => c.name);

    if (!name?.trim()) {
      toast.error("Add a product name first");
      return;
    }

    const result = await generateProductContent({
      storeId: activeStoreId,
      name,
      description: description ?? undefined,
      categoryNames,
    });

    if (result) {
      form.setValue("description", result.description, { shouldDirty: true });
      form.setValue("details", result.details, { shouldDirty: true });
      form.setValue("howItFeelsAndLooks", result.howItFeelsAndLooks, {
        shouldDirty: true,
      });
      form.setValue("whyYouWillLoveIt", result.whyYouWillLoveIt, {
        shouldDirty: true,
      });
    } else {
      toast.error("Failed to generate product content");
    }
  };

  const onSubmit: SubmitHandler<any> = async (values) => {
    setSubmitError(null);

    try {
      setIsSubmitting(true);

      let imagesDto: any[] | undefined = undefined;

      // only replace images if user picked new ones
      if (localImages.length) {
        const productName = values.name || "Product image";

        // Existing images are re-submitted ahead of the new ones — the
        // backend replaces the whole set, so omitting them would delete
        // them (the old behavior this fixes).
        const savedDto = savedSorted.map((img: any, idx: number) => ({
          url: img.url,
          fileName: img.fileName ?? undefined,
          mimeType: img.mimeType ?? "image/jpeg",
          altText: img.altText ?? productName,
          position: idx,
        }));
        const offset = savedDto.length;

        const fileEntries = localImages
          .map((img, idx) => ({ img, idx }))
          .filter((e) => e.img.file);
        const files = fileEntries.map((e) => e.img.file!);

        const uploads = files.length ? await presignUploads(files) : [];
        if (uploads.length !== files.length) {
          throw new Error("Upload URLs mismatch");
        }
        await Promise.all(
          uploads.map((u, idx) => uploadToS3Put(u.uploadUrl, files[idx])),
        );

        const dtoByIndex: any[] = [];
        fileEntries.forEach((e, i) => {
          dtoByIndex[e.idx] = {
            key: uploads[i].key,
            url: uploads[i].url,
            fileName: sanitizeFileName(files[i].name || `img-${e.idx}.jpg`),
            mimeType: files[i].type || "image/jpeg",
            altText: productName,
            position: offset + e.idx,
          };
        });

        const libraryEntries = localImages
          .map((img, idx) => ({ img, idx }))
          .filter((e) => e.img.library);
        await Promise.all(
          libraryEntries.map(async (e) => {
            const res = await axios.post("/api/media/copy-to-product", {
              id: e.img.library!.id,
              source: e.img.library!.source,
            });
            const copied = res.data?.data ?? res.data;
            dtoByIndex[e.idx] = {
              key: copied.key,
              url: copied.url,
              fileName: copied.fileName ?? e.img.library!.fileName,
              mimeType: copied.mimeType ?? e.img.library!.mimeType,
              altText: productName,
              position: offset + e.idx,
            };
          }),
        );

        imagesDto = [...savedDto, ...dtoByIndex.filter(Boolean)];
      }

      const payload = buildPayload(values, imagesDto);

      await updateProduct(payload, setSubmitError);

      // clear after save
      setLocalImages((prev) => {
        prev.forEach((i) => i.file && URL.revokeObjectURL(i.previewUrl));
        return [];
      });
      form.setValue("images", [], { shouldDirty: false });
      if (watchedProductType === "variable")
        form.setValue("defaultImageIndex", 0, { shouldDirty: false });
    } catch (e: any) {
      setSubmitError(e?.message ?? "Failed to update product");
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentStatus = product ? (product as any).status : "draft";
  const watchedStatus = useWatch({ control: form.control, name: "status" });
  const displayStatus = watchedStatus ?? currentStatus;
  const productType =
    useWatch({ control: form.control, name: "productType" }) ?? "variable";

  const currentDefault =
    useWatch({ control: form.control, name: "defaultImageIndex" }) ?? 0;

  const openStatusEditor = () => {
    form.setValue("status", currentStatus, { shouldDirty: false });
    setIsEditingStatus(true);
  };

  if (status === "loading" && isLoading) return <Loading />;

  const savedImages = ((product as any)?.images ?? []) as Array<any>;
  const savedSorted = [...savedImages].sort(
    (a: any, b: any) => (a.position ?? 0) - (b.position ?? 0),
  );

  // Saved images and new picks display TOGETHER — showing only one set made
  // the first library pick look like it wiped the existing gallery.
  const displayImages = [
    ...savedSorted.map((s: any) => ({
      src: (s.url ?? s.src) as string,
      isNew: false,
      id: s.id as string | null,
      localIdx: -1,
    })),
    ...localImages.map((u, i) => ({
      src: u.previewUrl,
      isNew: true,
      id: null as string | null,
      localIdx: i,
    })),
  ].slice(0, maxImages);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit product"
        description="Update product details, categories and linked products."
      >
        <div className="flex items-center gap-2">
          {liveStoreUrl && product?.slug && (() => {
            const notSellableReason =
              product.status !== "active"
                ? product.status === "draft"
                  ? "Draft — not published yet."
                  : "Archived — not visible to customers."
                : !product.channels?.includes("storefront")
                  ? "Hidden from the storefront channel."
                  : null;

            if (notSellableReason) {
              return (
                <Tooltip>
                  <TooltipTrigger asChild>
                    {/* disabled buttons don't fire hover events, so the
                        tooltip trigger needs to live on a wrapping span */}
                    <span className="inline-block cursor-not-allowed">
                      <Button variant="outline" disabled className="pointer-events-none">
                        <ExternalLink className="mr-1.5 h-4 w-4" />
                        View live product
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>{notSellableReason}</TooltipContent>
                </Tooltip>
              );
            }

            return (
              <Button variant="outline" asChild>
                <a
                  href={`${liveStoreUrl}/products/${product.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="mr-1.5 h-4 w-4" />
                  View live product
                </a>
              </Button>
            );
          })()}
          <Button
            type="submit"
            form="edit-product-form"
            disabled={isSubmitting}
            isLoading={isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </PageHeader>

      <Form {...form}>
        <form
          id="edit-product-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* LEFT */}
            <div className="lg:col-span-8 space-y-6">
              <div className="rounded-lg border p-4 space-y-4">
                <SectionHeading>Basic information</SectionHeading>

                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Classic T-Shirt" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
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
              </div>

              {productType === "simple" ? (
                <div className="rounded-lg border p-4 space-y-4">
                  <SectionHeading>Simple product details</SectionHeading>

                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="sku"
                      render={({ field }) => (
                        <FormItem>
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
                        <FormItem>
                          <FormLabel>Barcode</FormLabel>
                          <FormControl>
                            <Input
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

                  {/* Pricing */}
                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="regularPrice"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Regular price</FormLabel>
                          <FormControl>
                            <Input
                              inputMode="decimal"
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
                      name="salePrice"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sale price</FormLabel>
                          <FormControl>
                            <Input
                              inputMode="decimal"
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

                  {/* Inventory */}
                  <div className="grid grid-cols-2 gap-3">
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
                          <FormLabel>
                            <div>
                              <p className="md:hidden">Low stock</p>
                              <p className="hidden md:block">
                                Low stock threshold
                              </p>
                            </div>
                          </FormLabel>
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

                  {/* Dimensions */}
                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="weight"
                      render={({ field }) => (
                        <FormItem>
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
                        <FormItem>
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
                        <FormItem>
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

                    <FormField
                      control={form.control}
                      name="height"
                      render={({ field }) => (
                        <FormItem>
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
              ) : null}

              <div className="rounded-lg border p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <SectionHeading>Product details</SectionHeading>
                  <GenerateProductContentButton
                    onGenerate={handleGenerateContent}
                    isGenerating={isGeneratingContent}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="howItFeelsAndLooks"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>How it feels and looks</FormLabel>
                      <FormControl>
                        <Textarea
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          className="h-48 resize-none"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="whyYouWillLoveIt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Why you will love it</FormLabel>
                      <FormControl>
                        <Textarea
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          className="h-48 resize-none"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="details"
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
              </div>

              <div className="rounded-lg border p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <SectionHeading>SEO</SectionHeading>
                  <GenerateSeoButton
                    onGenerate={handleGenerateSeo}
                    isGenerating={isGeneratingSeo}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="seoTitle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SEO title</FormLabel>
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
                  name="seoDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SEO description</FormLabel>
                      <FormControl>
                        <Textarea
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          className="h-24 resize-none"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {submitError ? (
                  <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                    {submitError}
                  </div>
                ) : null}
              </div>
            </div>

            {/* RIGHT */}
            <div className="lg:col-span-4 space-y-6">
              <div className="rounded-lg border p-4 space-y-4">
                {!isEditingStatus ? (
                  <div className="flex items-center justify-between">
                    <div className="text-sm">
                      <span className="text-muted-foreground">Status: </span>{" "}
                      <span className="font-medium">
                        {STATUS_LABEL[displayStatus] ?? displayStatus}
                      </span>
                    </div>

                    <Button
                      type="button"
                      variant="clean"
                      size="sm"
                      onClick={openStatusEditor}
                    >
                      Edit
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Select
                              value={field.value ?? undefined}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className="w-64">
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="draft">Draft</SelectItem>
                                <SelectItem value="active">Publish</SelectItem>
                                <SelectItem value="archived">
                                  Archive
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="clean"
                        size="sm"
                        onClick={() => {
                          form.setValue("status", currentStatus, {
                            shouldDirty: false,
                          });
                          setIsEditingStatus(false);
                        }}
                      >
                        Cancel
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setIsEditingStatus(false)}
                      >
                        Done
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-lg border p-4 space-y-4">
                <SectionHeading>Sales channels</SectionHeading>
                <p className="text-xs text-muted-foreground -mt-2">
                  Where this product is sellable. Turn a channel off to hide
                  it there without affecting other channels.
                </p>
                <FormField
                  control={form.control}
                  name="channels"
                  render={({ field }) => {
                    const value: string[] = field.value ?? [];
                    const toggle = (channel: string, checked: boolean) => {
                      field.onChange(
                        checked
                          ? [...new Set([...value, channel])]
                          : value.filter((c) => c !== channel),
                      );
                    };
                    return (
                      <FormItem className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Online store</span>
                          <Switch
                            checked={value.includes("storefront")}
                            onCheckedChange={(v) => toggle("storefront", v)}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">POS</span>
                          <Switch
                            checked={value.includes("pos")}
                            onCheckedChange={(v) => toggle("pos", v)}
                          />
                        </div>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
              </div>

              <div className="rounded-lg border p-4 space-y-4">
                <SectionHeading>Product type</SectionHeading>

                <FormField
                  control={form.control}
                  name="productType"
                  render={({ field }) => {
                    return (
                      <FormItem>
                        <FormControl>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger className="w-64">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="variable">Variable</SelectItem>
                              <SelectItem value="simple">Simple</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
              </div>

              <div>
                <FormField
                  control={form.control}
                  name="moq"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>MOQ</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          value={field.value ?? ""}
                          onChange={field.onChange}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Images */}
              <div className="rounded-lg border p-4 space-y-4">
                <SectionHeading>{`Images (up to ${maxImages})`}</SectionHeading>


                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={localImages.length >= maxImages}
                  onClick={() => setLibraryOpen(true)}
                >
                  <ImageIcon className="mr-2 h-4 w-4" />
                  Choose from media library
                </Button>
                <div
                  {...getRootProps()}
                  className={cn(
                    "border rounded-lg w-full flex flex-col items-center justify-center p-6",
                    "border-dashed cursor-pointer hover:border-primary",
                  )}
                >
                  <input {...getInputProps()} />

                  {displayImages.length ? (
                    <div className="grid grid-cols-3 gap-2 w-full">
                      {displayImages.slice(0, maxImages).map((img, idx) => (
                        <div
                          key={img.id ?? idx}
                          className={cn(
                            "relative rounded-lg overflow-hidden border",
                            idx === currentDefault ? "ring-2 ring-primary" : "",
                          )}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (img.isNew) {
                                removeImage(img.localIdx);
                              } else if (img.id) {
                                deleteSavedImage(img.id);
                              }
                            }}
                            disabled={!!deletingImageId}
                            className="absolute top-1 right-1 z-10 rounded-full bg-background/80 p-1 hover:bg-background disabled:opacity-50"
                            aria-label="Remove image"
                          >
                            <X className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDefaultImageIndex(idx);
                            }}
                            className="absolute bottom-1 left-1 z-10 rounded-md bg-background/80 px-2 py-1 text-xs hover:bg-background"
                          >
                            {idx === currentDefault ? "Default" : "Set default"}
                          </button>

                          <Image
                            src={img.src}
                            alt="Product image"
                            className="h-24 w-full object-cover"
                            width={220}
                            height={220}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex h-40 w-full items-center justify-center rounded-lg bg-muted/30">
                      <UserIcon className="h-10 w-10 text-muted-foreground" />
                    </div>
                  )}

                  <div className="mt-4 text-center text-sm text-muted-foreground">
                    {isDragActive ? (
                      <p className="text-primary">Drop the files here…</p>
                    ) : (
                      <div className="flex flex-col items-center gap-2">
                        <UploadCloud className="h-5 w-5" />
                        <p>{`Drag & drop or click to upload (up to ${maxImages})`}</p>
                      </div>
                    )}
                  </div>
                </div>


                <FormField
                  control={form.control}
                  name="images"
                  render={() => (
                    <FormItem>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="defaultImageIndex"
                  render={() => (
                    <FormItem>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="rounded-lg border p-4 space-y-2">
                <SectionHeading>Categories</SectionHeading>
                <CategoryCheckboxPicker
                  name="categoryIds"
                  onCreateCategory={async (payload, setError) =>
                    createCategory(payload, setError)
                  }
                />
              </div>

              <div className="rounded-lg border p-4 space-y-2">
                <SectionHeading>Linked products</SectionHeading>
                <ProductUpsellCrossSellLinks />
              </div>
            </div>
          </div>
        </form>
      </Form>

      <MediaLibrary
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={addFromLibrary}
        companyId={session?.user?.companyId ?? ""}
        multiple
        accept="images"
        session={session}
      />
    </div>
  );
}

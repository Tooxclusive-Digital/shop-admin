/* eslint-disable @typescript-eslint/no-explicit-any */

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { SubmitHandler, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { useDone } from "@/shared/hooks/use-done";
import { Switch } from "@/shared/ui/switch";
import { CreateProductSchema } from "../schema/create-product.schema";
import { CreateProductPayload } from "../types/product.type";
import { useCreateProduct } from "../hooks/use-product";
import { SectionHeading } from "@/shared/ui/section-heading";
import { ProductSpecsSection } from "./product-specs-section";
import {
  replaceProductSpecs,
  setDimensionsImage,
} from "../api/product-specs.api";
import type {
  PendingDimensionsImage,
  SpecDraft,
} from "../types/product-spec.type";
import { SimpleProductFields } from "./simple-product-fields";
import {
  DEFAULT_DIMENSION_UNIT,
  asDimensionUnit,
} from "../config/dimension-units";
import { ProductTypeCard } from "./product-type-card";
import Image from "next/image";
import { CategoryCheckboxPicker } from "@/features/products/categories/ui/category-checkbox-picker";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import { ProductUpsellCrossSellLinks } from "./product-upsell-cross-sell-link";
import PageHeader from "@/shared/ui/page-header";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { ProductStatusSelect } from "./product-status-select";
import { useDropzone } from "react-dropzone";
import {
  Image as ImageIcon,
  ImagePlus,
  Star,
  UploadCloud,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { TiptapEditor } from "@/shared/ui/tiptap-editor";
import { useGenerateSeo } from "@/features/seo/hooks/use-generate-seo";
import { GenerateSeoButton } from "@/features/seo/ui/generate-seo-button";
import { useGenerateProductContent } from "../hooks/use-generate-product-content";
import { GenerateProductContentButton } from "./generate-product-content-button";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { ProductVideoField } from "./product-video-field";
import { MAX_SIMPLE_IMAGES, MAX_VARIABLE_IMAGES } from "../config/photo-limits";
import { PHOTO_GRID_CLASS, PreparingPhotoTiles } from "./product-photo-tiles";
import {
  formatVideoMeta,
  isVideoMime,
  useProductVideo,
} from "../hooks/use-product-video";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  MediaLibrary,
  type MediaItem,
} from "@/features/content/files/ui/media-library";
import { BackButton } from "@/shared/ui/back-button";
import {
  PresignedUpload,
  sanitizeFileName,
  uploadToS3Put,
} from "@/lib/s3-upload";
import { toWebP } from "@/lib/to-webp";

type AddProductPageProps = {
  afterCreatePath?: (productId: string) => string;
};

type LocalImage = {
  /** Present for freshly-dropped files; absent for library picks. */
  file?: File;
  previewUrl: string; // object URL (files) or S3 URL (library picks)
  /** Present when the image was picked from the media library. */
  library?: {
    id: string;
    source: "media" | "product-image";
    fileName: string;
    mimeType: string;
  };
};

export function AddProduct({ afterCreatePath }: AddProductPageProps) {
  const { activeStoreId } = useStoreScope();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const router = useRouter();
  const created = useDone();
  const { createProduct } = useCreateProduct();
  const { createCategory, categories } = useCategories(
    session,
    axios,
    activeStoreId,
  );
  const { generate: generateSeo, isGenerating: isGeneratingSeo } =
    useGenerateSeo(axios);
  const {
    generate: generateProductContent,
    isGenerating: isGeneratingContent,
  } = useGenerateProductContent(axios);

  const [isSubmitting, setIsSubmitting] = useState(false);
  // Photos dropped and still being converted to WebP.
  const [preparing, setPreparing] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Specs need a product id, which does not exist until the create call
  // returns — so they are collected here and saved immediately after,
  // the same shape as the image upload above.
  const [specRows, setSpecRows] = useState<SpecDraft[]>([]);
  const [dimensionsImage, setDimensionsImageDraft] =
    useState<PendingDimensionsImage | null>(null);
  const [localImages, setLocalImages] = useState<LocalImage[]>([]);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const video = useProductVideo();
  const { pick: pickVideo } = video;

  const form = useForm({
    resolver: zodResolver(CreateProductSchema),
    defaultValues: {
      name: "",
      description: "",
      status: "draft",
      productType: "variable",
      sku: "",
      barcode: "",
      regularPrice: "0",
      salePrice: "",
      costPrice: "",
      stockQuantity: "",
      lowStockThreshold: "",
      weight: "",
      length: "",
      width: "",
      height: "",
      dimensionUnit: DEFAULT_DIMENSION_UNIT,
      categoryIds: [],
      // Both on, matching what an unset value saved as. Left out, the
      // switches showed both channels off while the save sent both on,
      // and switching one "on" quietly turned the other off.
      channels: ["storefront", "pos"],
      links: { related: [], upsell: [], cross_sell: [] },
      seoTitle: "",
      seoDescription: "",
      howItFeelsAndLooks: "",
      whyYouWillLoveIt: "",
      details: "",
      images: [], // will contain keys on submit (not base64)
      defaultImageIndex: 0,
      moq: "1",
    },
    mode: "onSubmit",
  });

  const productType =
    useWatch({ control: form.control, name: "productType" }) ?? "variable";

  const maxImages = useMemo(
    () =>
      productType === "variable" ? MAX_VARIABLE_IMAGES : MAX_SIMPLE_IMAGES,
    [productType],
  );

  // cleanup object URLs
  useEffect(() => {
    return () => {
      localImages.forEach((i) => i.file && URL.revokeObjectURL(i.previewUrl));
    };
  }, [localImages]);

  // enforce limit when productType changes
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
  }, [maxImages, localImages, form]);

  const onDrop = useCallback(
    async (droppedFiles: File[]) => {
      if (!droppedFiles?.length) return;

      // A video dropped with the photos becomes the product's video.
      const droppedVideo = droppedFiles.find((f) => isVideoMime(f.type));
      if (droppedVideo) void pickVideo(droppedVideo);
      const acceptedFiles = droppedFiles.filter((f) => !isVideoMime(f.type));
      if (!acceptedFiles.length) return;

      const remaining = maxImages - localImages.length - preparing;
      if (remaining <= 0) return;

      const nextFiles = acceptedFiles.slice(0, remaining);

      // Convert all to WebP before storing. Placeholder tiles hold their
      // places meanwhile: a batch of phone photos takes a few seconds.
      setPreparing((n) => n + nextFiles.length);
      let converted: File[];
      try {
        converted = await Promise.all(nextFiles.map((f) => toWebP(f)));
      } finally {
        setPreparing((n) => n - nextFiles.length);
      }

      const newOnes = converted.map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file), // preview uses WebP too
      }));

      setLocalImages((prev) => [...prev, ...newOnes].slice(0, maxImages));
    },
    [localImages.length, maxImages, pickVideo, preparing],
  );

  const addFromLibrary = useCallback(
    (items: MediaItem[]) => {
      setLocalImages((prev) => {
        const remaining = maxImages - prev.length;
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
    },
    [maxImages],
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
      form.setValue("defaultImageIndex", index, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    [form],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [], "video/mp4": [], "video/webm": [] },
    multiple: maxImages > 1,
    maxFiles: maxImages,
  });

  async function presignUploads(files: File[]) {
    const payload = {
      count: files.length,
      files: files.map((f) => ({
        fileName: sanitizeFileName(f.name || `upload-${Date.now()}`),
        mimeType: f.type || "image/jpeg",
      })),
      storeId: activeStoreId,
      // optionally pass companyId/productId if your API needs it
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
      status: values.status ?? "draft",
      productType: values.productType as any,
      seoTitle: values.seoTitle ?? null,
      seoDescription: values.seoDescription ?? null,
      categoryIds: values.categoryIds ?? [],
      channels: values.channels ?? ["storefront", "pos"],
      links: values.links ?? { related: [], upsell: [], cross_sell: [] },
      metadata: md,
      // Never sent before, so whatever was typed was dropped and every
      // product was created with 1. Left out when blank or not a whole
      // number of at least 1, which the API would reject.
      ...(Number.isInteger(Number(values.moq)) && Number(values.moq) >= 1
        ? { moq: String(values.moq) }
        : {}),
      images: imagesDto?.length ? imagesDto : undefined,
      defaultImageIndex:
        typeof values.defaultImageIndex === "number"
          ? values.defaultImageIndex
          : 0,

      ...(isSimple
        ? {
            sku: values.sku?.trim() ? values.sku.trim() : null,
            barcode: values.barcode?.trim() ? values.barcode.trim() : null,

            regularPrice: values.regularPrice ?? "0",
            // Empty string clears it: a merchant who typed the wrong cost
            // must be able to remove it, and null means "unknown" rather
            // than zero to every margin report downstream.
            costPrice: values.costPrice?.trim()
              ? values.costPrice.trim()
              : null,
            salePrice: values.salePrice?.trim()
              ? values.salePrice.trim()
              : null,

            stockQuantity: values.stockQuantity?.trim() || null,
            lowStockThreshold: values.lowStockThreshold?.trim() || null,

            weight: values.weight?.trim() || null,
            length: values.length?.trim() || null,
            width: values.width?.trim() || null,
            height: values.height?.trim() || null,
            dimensionUnit: asDimensionUnit(values.dimensionUnit),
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
    const categoryIds = (form.getValues("categoryIds") ?? []) as string[];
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

      // 1) resolve images to S3 keys — fresh files get presign+upload,
      // library picks get server-side copied into a product-owned key so
      // deleting the library file later can't break the product.
      let imagesDto: any[] | undefined = undefined;

      if (localImages.length || video.pending) {
        const productName = values.name || "Product image";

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
            position: e.idx,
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
              position: e.idx,
            };
          }),
        );

        imagesDto = dtoByIndex.filter(Boolean);

        // The video goes after the photos.
        const videoDto = await video.upload(presignUploads, productName);
        if (videoDto) {
          imagesDto.push({ ...videoDto, position: imagesDto.length });
        }
      }

      // 2) create product with keys/urls
      const payload = buildPayload(values, imagesDto);

      const res = await createProduct(payload, (msg) => setSubmitError(msg));
      if (!res) return;

      const productId = res?.id ?? res?.data?.id;

      if (productId) {
        // Saved after the product exists, and deliberately not allowed to
        // fail the whole submit: the product is already created at this
        // point, so throwing here would strand it and re-submitting would
        // make a duplicate. Warn and let them add the specs on the edit
        // page instead.
        const filledSpecs = specRows.filter(
          (r) => r.label.trim() && r.value.trim(),
        );
        if (filledSpecs.length) {
          try {
            await replaceProductSpecs(
              axios,
              productId,
              filledSpecs.map((r, i) => ({
                group: r.group.trim() || null,
                label: r.label.trim(),
                value: r.value.trim(),
                unit: r.unit.trim() || null,
                position: i + 1,
              })),
            );
          } catch {
            toast.error(
              "Product created, but its specifications did not save. Add them from the product page.",
            );
          }
        }

        // Same rule as the specs above: the product exists now, so a
        // failure here warns rather than failing the submit.
        if (dimensionsImage) {
          try {
            await setDimensionsImage(axios, productId, {
              key: dimensionsImage.key,
              mimeType: dimensionsImage.mimeType,
            });
          } catch {
            toast.error(
              "Product created, but its dimensions diagram did not save. Add it from the product page.",
            );
          }
        }

        const isSimple = (values.productType ?? "variable") === "simple";
        const next = afterCreatePath
          ? afterCreatePath(productId)
          : isSimple
            ? `/products`
            : `/products/${productId}/variants`;

        created.leave(() => router.push(next));
        return;
      }

      created.leave(() => router.push(`/products`));
    } catch (error: any) {
      setSubmitError(error?.message ?? "Failed to create product");
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentDefault =
    useWatch({ control: form.control, name: "defaultImageIndex" }) ?? 0;
  const statusValue = useWatch({ control: form.control, name: "status" });

  const videoField = (
    <ProductVideoField
      src={video.pending?.previewUrl ?? null}
      name={video.pending?.file.name}
      meta={
        video.pending
          ? formatVideoMeta(video.pending.seconds, video.pending.file.size)
          : undefined
      }
      isNew={!!video.pending}
      progress={video.progress}
      heavy={video.heavy}
      error={video.error}
      disabled={isSubmitting && video.progress == null}
      onPick={pickVideo}
      onRemove={video.clear}
    />
  );

  return (
    <div className="space-y-6">
      <BackButton href="/products?tab=products" label="Back to products" />

      <PageHeader title="Add product" />

      <Form {...form}>
        <form
          id="add-product-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* LEFT COLUMN */}
            <div className="lg:col-span-7 space-y-6">
              {/* Basics */}
              <div className="rounded-xl border p-5 space-y-4">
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
                          placeholder="What it is, what it's made of, who it's for."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="lg:hidden space-y-6">
                <ProductTypeCard />

                <div className="rounded-xl border p-5 space-y-3">
                  <p className="text-sm font-medium">Sales channels</p>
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

                <div>
                  <FormField
                    control={form.control}
                    name="moq"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum order</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="numeric"
                            placeholder="1"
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
                <div className="rounded-xl border p-5 space-y-4">
                  <SectionHeading>{`Images (optional, up to ${maxImages})`}</SectionHeading>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    disabled={localImages.length + preparing >= maxImages}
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

                    {localImages.length || preparing ? (
                      <div className={PHOTO_GRID_CLASS}>
                        {localImages.map((img, idx) => (
                          <div
                            key={idx}
                            className={cn(
                              "relative rounded-lg overflow-hidden border",
                              idx === currentDefault
                                ? "ring-2 ring-primary"
                                : "",
                            )}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeImage(idx);
                              }}
                              className="absolute top-1 right-1 z-10 rounded-full bg-background/80 p-0.5 hover:bg-background"
                              aria-label="Remove image"
                            >
                              <X className="size-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDefaultImageIndex(idx);
                              }}
                              className="absolute bottom-1 left-1 z-10 rounded-full bg-background/80 p-1 hover:bg-background"
                              aria-label={
                                idx === currentDefault
                                  ? "Default image"
                                  : "Set as default image"
                              }
                              title={
                                idx === currentDefault
                                  ? "Default"
                                  : "Set default"
                              }
                            >
                              <Star
                                className={cn(
                                  "size-3",
                                  idx === currentDefault &&
                                    "fill-primary text-primary",
                                )}
                              />
                            </button>

                            <Image
                              src={img.previewUrl}
                              alt="Product image"
                              className="aspect-square w-full object-cover"
                              width={160}
                              height={160}
                            />
                          </div>
                        ))}
                        <PreparingPhotoTiles count={preparing} />
                      </div>
                    ) : (
                      <div className="flex h-40 w-full items-center justify-center rounded-lg bg-muted/30">
                        <span className="flex size-12 items-center justify-center rounded-xl border bg-card text-muted-foreground shadow-xs">
                          <ImagePlus className="size-6" />
                        </span>
                      </div>
                    )}

                    <div className="mt-4 text-center text-sm text-muted-foreground">
                      {isDragActive ? (
                        <p className="text-primary">Drop the files here…</p>
                      ) : preparing ? (
                        <p role="status">
                          {`Preparing ${preparing} ${preparing === 1 ? "photo" : "photos"}…`}
                        </p>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <UploadCloud className="h-5 w-5" />
                          <p>
                            Drag & drop or click to upload{" "}
                            {localImages.length
                              ? `(you can add ${maxImages - localImages.length} more)`
                              : `(up to ${maxImages})`}
                          </p>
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

                  {videoField}
                </div>

                {/* Categories */}
                <div className="rounded-xl border p-5 space-y-2">
                  <SectionHeading>Collections</SectionHeading>
                  <CategoryCheckboxPicker
                    name="categoryIds"
                    onCreateCategory={async (payload, setError) => {
                      return createCategory(payload, setError);
                    }}
                  />
                </div>
              </div>

              {productType === "simple" ? (
                <SimpleProductFields form={form} />
              ) : null}

              {/* Product details */}
              <div className="rounded-xl border p-5 space-y-4">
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
                          placeholder="Write how the product feels, looks, fit, texture..."
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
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
                          placeholder="Key benefits, reasons to buy, unique selling points..."
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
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
                          placeholder="Materials, care, what's in the box."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Specs */}
              <div className="rounded-xl border p-5 space-y-4">
                <ProductSpecsSection
                  value={specRows}
                  onChange={setSpecRows}
                  dimensionsImage={dimensionsImage}
                  onDimensionsImageChange={setDimensionsImageDraft}
                />
              </div>

              {/* SEO */}
              <div className="rounded-xl border p-5 space-y-4">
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
                          placeholder="Optional"
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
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
                          placeholder="Optional"
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                          className="h-24 resize-none"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="lg:col-span-5 space-y-6">
              <div className="hidden lg:block space-y-6">
                <ProductTypeCard />

                {/* Sales channels */}
                <div className="rounded-xl border p-5 space-y-4">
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

                <div>
                  <FormField
                    control={form.control}
                    name="moq"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum order</FormLabel>
                        <FormControl>
                          <Input
                            inputMode="numeric"
                            placeholder="1"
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
                <div className="rounded-xl border p-5 space-y-4">
                  <SectionHeading>{`Images (optional, up to ${maxImages})`}</SectionHeading>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    disabled={localImages.length + preparing >= maxImages}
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

                    {localImages.length || preparing ? (
                      <div className={PHOTO_GRID_CLASS}>
                        {localImages.map((img, idx) => (
                          <div
                            key={idx}
                            className={cn(
                              "relative rounded-lg overflow-hidden border",
                              idx === currentDefault
                                ? "ring-2 ring-primary"
                                : "",
                            )}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeImage(idx);
                              }}
                              className="absolute top-1 right-1 z-10 rounded-full bg-background/80 p-0.5 hover:bg-background"
                              aria-label="Remove image"
                            >
                              <X className="size-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDefaultImageIndex(idx);
                              }}
                              className="absolute bottom-1 left-1 z-10 rounded-full bg-background/80 p-1 hover:bg-background"
                              aria-label={
                                idx === currentDefault
                                  ? "Default image"
                                  : "Set as default image"
                              }
                              title={
                                idx === currentDefault
                                  ? "Default"
                                  : "Set default"
                              }
                            >
                              <Star
                                className={cn(
                                  "size-3",
                                  idx === currentDefault &&
                                    "fill-primary text-primary",
                                )}
                              />
                            </button>

                            <Image
                              src={img.previewUrl}
                              alt="Product image"
                              className="aspect-square w-full object-cover"
                              width={160}
                              height={160}
                            />
                          </div>
                        ))}
                        <PreparingPhotoTiles count={preparing} />
                      </div>
                    ) : (
                      <div className="flex h-40 w-full items-center justify-center rounded-lg bg-muted/30">
                        <span className="flex size-12 items-center justify-center rounded-xl border bg-card text-muted-foreground shadow-xs">
                          <ImagePlus className="size-6" />
                        </span>
                      </div>
                    )}

                    <div className="mt-4 text-center text-sm text-muted-foreground">
                      {isDragActive ? (
                        <p className="text-primary">Drop the files here…</p>
                      ) : preparing ? (
                        <p role="status">
                          {`Preparing ${preparing} ${preparing === 1 ? "photo" : "photos"}…`}
                        </p>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <UploadCloud className="h-5 w-5" />
                          <p>
                            Drag & drop or click to upload{" "}
                            {localImages.length
                              ? `(you can add ${maxImages - localImages.length} more)`
                              : `(up to ${maxImages})`}
                          </p>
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

                  {videoField}
                </div>

                {/* Categories */}
                <div className="rounded-xl border p-5 space-y-2">
                  <SectionHeading>Collections</SectionHeading>
                  <CategoryCheckboxPicker
                    name="categoryIds"
                    onCreateCategory={async (payload, setError) => {
                      return createCategory(payload, setError);
                    }}
                  />
                </div>
              </div>

              {/* Linked Products */}
              <div className="rounded-xl border p-5 space-y-2">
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

      {/* Pinned rather than in the header: on a form this long the action
          scrolls out of sight almost immediately. */}
      <FormActionBar contentClassName="flex-wrap">
        <Button
          type="submit"
          form="add-product-form"
          disabled={isSubmitting || preparing > 0}
          isLoading={isSubmitting || preparing > 0}
          busyLabel={
            preparing > 0 && !isSubmitting ? "Preparing photos" : "Creating"
          }
          doneLabel="Created"
          isDone={created.isDone}
        >
          Create & continue
        </Button>
        <ProductStatusSelect
          value={statusValue}
          onChange={(value) =>
            form.setValue("status", value as "draft" | "active" | "archived", {
              shouldDirty: true,
            })
          }
        />
        {/* Next to the button that caused it: at the end of the SEO card
            it was a long scroll from where the merchant pressed save. */}
        {submitError ? (
          <p role="alert" className="min-w-0 truncate text-sm text-destructive">
            {submitError}
          </p>
        ) : null}
      </FormActionBar>
    </div>
  );
}

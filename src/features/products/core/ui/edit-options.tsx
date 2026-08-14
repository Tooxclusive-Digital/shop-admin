/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { FaPlus } from "react-icons/fa6";
import { ImagePlus, Loader2 } from "lucide-react";
import { DeleteIconDialog } from "@/shared/ui/delete-dialog-icon";
import { GiHamburgerMenu } from "react-icons/gi";
import { toast } from "sonner";

type PresignedUpload = { key: string; uploadUrl: string; url: string };

function sanitizeFileName(name: string) {
  return (name || "upload")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9._-]/g, "")
    .slice(0, 120);
}

async function presignOptionValueImage(file: File): Promise<PresignedUpload> {
  const res = await fetch("/api/uploads/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      files: [
        {
          fileName: sanitizeFileName(file.name || `upload-${Date.now()}.jpg`),
          mimeType: file.type || "image/jpeg",
        },
      ],
    }),
  });

  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || "Failed to presign upload");
  }

  const data = (await res.json()) as { uploads: PresignedUpload[] };
  const first = data.uploads?.[0];
  if (!first) throw new Error("No presigned upload returned");
  return first;
}

async function putToS3(uploadUrl: string, file: File) {
  const res = await fetch(uploadUrl, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type || "application/octet-stream" },
  });
  if (!res.ok) throw new Error("Failed to upload image");
}

/** One value's shared photo — click to attach/replace. Shows a spinner
 * while uploading, falls back to a plain "add photo" icon. Every variant
 * that includes this value inherits the attached photo, unless that
 * specific variant has its own direct image (which wins). */
function OptionValueImageUpload({
  value,
  onAttach,
  disabled,
}: {
  value: { id: string; value: string; image?: { url: string } | null };
  onAttach: (args: {
    optionValueId: string;
    imageKey: string;
    imageUrl: string;
    fileName?: string;
    mimeType?: string;
  }) => Promise<unknown>;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const presigned = await presignOptionValueImage(file);
      await putToS3(presigned.uploadUrl, file);
      await onAttach({
        optionValueId: value.id,
        imageKey: presigned.key,
        imageUrl: presigned.url,
        fileName: file.name,
        mimeType: file.type,
      });
      toast.success(`Photo saved for "${value.value}"`);
    } catch (err: any) {
      toast.error(err?.message ?? "Could not attach photo");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        inputRef.current?.click();
      }}
      disabled={disabled || uploading}
      title={value.image ? "Replace photo" : "Add photo"}
      className="relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted"
    >
      {uploading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : value.image?.url ? (
        <Image src={value.image.url} alt={value.value} fill className="object-cover" />
      ) : (
        <ImagePlus className="h-3 w-3 text-muted-foreground" />
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </button>
  );
}

export const EditableOption = ({
  options,
  createOptionValue,
  attachOptionValueImage,
  deleteOptionDisabled,
  deleteValueDisabled,
}: {
  options: any[];
  createOptionValue: any;
  attachOptionValueImage: any;
  // optional: pass disabled flags from parent if you want
  deleteOptionDisabled?: boolean;
  deleteValueDisabled?: boolean;
  productId: string;
}) => {
  const [openOptionId, setOpenOptionId] = useState<string | null>(null);

  // store input per option (so typing in one doesn't affect another)
  const [newValueByOption, setNewValueByOption] = useState<
    Record<string, string>
  >({});

  const toggle = (optionId: string) => {
    setOpenOptionId((prev) => (prev === optionId ? null : optionId));
  };

  const setNewValue = (optionId: string, value: string) => {
    setNewValueByOption((prev) => ({ ...prev, [optionId]: value }));
  };

  const addValue = async (optionId: string) => {
    const next = (newValueByOption[optionId] ?? "").trim();
    if (!next) return;

    await createOptionValue.mutateAsync({ optionId, value: next });

    // clear only this option input
    setNewValue(optionId, "");
  };

  const isBusy = !!createOptionValue?.isPending;

  return (
    <div className="space-y-3">
      {options.map((opt) => {
        const isOpen = openOptionId === opt.id;
        const inputVal = newValueByOption[opt.id] ?? "";

        return (
          <div
            key={opt.id}
            className="rounded-md border cursor-pointer"
            onClick={() => toggle(opt.id)}
          >
            {/* HEADER */}
            <div className="flex items-center justify-between gap-2 px-5 py-2">
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{opt.name}</div>
                <div className="text-xs text-muted-foreground">
                  {opt.values?.length ?? 0} values
                </div>
              </div>

              <div className="flex items-center gap-2">
                <GiHamburgerMenu />
                {/* Edit = toggle accordion */}
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => toggle(opt.id)}
                  disabled={isBusy}
                >
                  Edit
                </Button>

                {/* Delete option */}
                <DeleteIconDialog
                  endpoint={`/api/catalog/options/${opt.id}`}
                  refetchKey="product-options"
                  successMessage="Option deleted"
                  title="Delete option?"
                  description="This will delete the option and all its values."
                  disabled={deleteOptionDisabled || isBusy}
                />
              </div>
            </div>

            {/* PANEL */}
            <div
              className={cn(
                "grid transition-[grid-template-rows] duration-200 ease-out",
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
              )}
            >
              <div className="overflow-hidden">
                <div className="p-3 space-y-4">
                  {/* Values */}
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-muted-foreground">
                      Values
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(opt.values ?? []).length ? (
                        opt.values.map((v: any) => (
                          <Badge
                            key={v.id}
                            variant="outline"
                            className="gap-2 px-3"
                          >
                            <OptionValueImageUpload
                              value={v}
                              onAttach={(args) =>
                                attachOptionValueImage.mutateAsync(args)
                              }
                              disabled={isBusy}
                            />
                            <span>{v.value}</span>
                            <DeleteIconDialog
                              endpoint={`/api/catalog/option-values/${v.id}`}
                              refetchKey="product-options"
                              successMessage="Value deleted"
                              title="Delete value?"
                              description="This removes the value from the option."
                              disabled={deleteValueDisabled || isBusy}
                              useIconButton={true}
                            />
                          </Badge>
                        ))
                      ) : (
                        <div className="text-xs text-muted-foreground">
                          No values yet.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Add value */}
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      Add value
                    </p>

                    <div className="flex items-center gap-2">
                      <Input
                        value={inputVal}
                        onChange={(e) => setNewValue(opt.id, e.target.value)}
                        placeholder="e.g. Small, Red, 500ml"
                        className="h-9"
                        disabled={isBusy}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") addValue(opt.id);
                        }}
                      />
                      <Button
                        type="button"
                        variant="clean"
                        disabled={isBusy || !inputVal.trim()}
                        onClick={() => addValue(opt.id)}
                        className="h-10 text-xs"
                      >
                        <FaPlus />
                        Add
                      </Button>
                    </div>
                  </div>

                  {/* Close */}
                  <div className="pt-1">
                    <Button
                      type="button"
                      variant="clean"
                      size="sm"
                      onClick={() => setOpenOptionId(null)}
                    >
                      Close
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

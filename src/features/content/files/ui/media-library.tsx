"use client";

import { useState, useEffect, useRef } from "react";
import {
  X,
  Upload,
  Search,
  Check,
  Image as ImageIcon,
  File,
  Loader2,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { cn } from "@/lib/utils";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGetMediaFiles } from "../hooks/use-media";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useMediaPermissions } from "../hooks/use-media-permissions";
import { toWebP } from "@/lib/to-webp";

export type MediaItem = {
  id: string;
  url: string;
  fileName: string;
  mimeType: string;
  createdAt: string;
  size?: number | null;
  source?: "media" | "product-image";
};

type MediaLibraryProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (items: MediaItem[]) => void;
  companyId: string;
  multiple?: boolean;
  accept?: "images" | "all";
  selected?: string[];
  session?: { backendTokens?: { accessToken?: string } } | null;
};

function formatBytes(bytes?: number | null) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isImage(mimeType: string) {
  return mimeType.startsWith("image/");
}

export function MediaLibrary({
  open,
  onClose,
  onSelect,
  companyId,
  multiple = false,
  accept = "all",
  selected: controlledSelected = [],
  session,
}: MediaLibraryProps) {
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canUpload } = useMediaPermissions(permissions);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(
    new Set(controlledSelected),
  );
  const [activeTab, setActiveTab] = useState<"library" | "upload">("library");
  const PAGE_SIZE = 60;
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<
    Record<string, "preparing" | "pending" | "done" | "error">
  >({});
  const [dragOver, setDragOver] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => {
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setLimit(PAGE_SIZE); // new search starts from the first page
    }, 350);

    return () => clearTimeout(searchTimeout.current);
  }, [search]);

  const { data, isLoading, refetch } = useGetMediaFiles(
    {
      storeId: activeStoreId || undefined,
      search: debouncedSearch || undefined,
      limit,
    },
    session,
  );

  const items: MediaItem[] = Array.isArray(data) ? (data as MediaItem[]) : [];

  useEffect(() => {
    if (open) {
      setSelected(new Set(controlledSelected));
      refetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (!multiple) next.clear();
        next.add(id);
      }
      return next;
    });
  }

  async function handleFiles(files: FileList | File[]) {
    if (!activeStoreId) return;

    const picked = Array.from(files).filter((f) =>
      accept === "images" ? f.type.startsWith("image/") : true,
    );
    if (!picked.length) return;

    setUploading(true);
    // Rows keep the name the merchant picked; the upload may be a .webp.
    const progMap: Record<string, "preparing" | "pending" | "done" | "error"> =
      {};
    picked.forEach((f) => (progMap[f.name] = "preparing"));
    setUploadProgress({ ...progMap });

    // Photos go up as WebP, like product photos: a full-size JPEG is
    // about 4x the bytes for no visible difference. Other files as is.
    const fileArray = await Promise.all(
      picked.map((f) => (f.type.startsWith("image/") ? toWebP(f) : f)),
    );
    picked.forEach((f) => (progMap[f.name] = "pending"));
    setUploadProgress({ ...progMap });

    let uploads: Array<{ key: string; uploadUrl: string; url: string }>;

    try {
      // media-presign proxies to the backend's media (library) presign —
      // NOT the products one, which would put files under a product prefix.
      const res = await fetch("/api/uploads/media-presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId: activeStoreId,
          folder: "files",
          files: fileArray.map((f) => ({
            fileName: f.name,
            mimeType: f.type,
          })),
        }),
      });
      if (!res.ok) throw new Error(`presign ${res.status}`);

      const data = await res.json();
      uploads = data.uploads ?? data?.data?.uploads;
      if (!uploads?.length) throw new Error("no uploads returned");
    } catch {
      picked.forEach((f) => (progMap[f.name] = "error"));
      setUploadProgress({ ...progMap });
      setUploading(false);
      return;
    }

    const newItems: MediaItem[] = [];

    await Promise.all(
      fileArray.map(async (file, i) => {
        const { key, uploadUrl, url } = uploads[i];

        try {
          const putRes = await fetch(uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": file.type },
            body: file,
          });
          if (!putRes.ok) throw new Error(`s3 ${putRes.status}`);

          const finalRes = await fetch("/api/uploads/finalize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              storeId: activeStoreId,
              key,
              url,
              fileName: file.name,
              mimeType: file.type,
              folder: "files",
              tag: "media-library",
            }),
          });
          if (!finalRes.ok) throw new Error(`finalize ${finalRes.status}`);

          const payload = await finalRes.json();
          const created: MediaItem = payload?.data ?? payload;
          newItems.push(created);
          progMap[picked[i].name] = "done";
        } catch {
          progMap[picked[i].name] = "error";
        }

        setUploadProgress({ ...progMap });
      }),
    );

    if (newItems.length) {
      setSelected((prev) => {
        const next = multiple ? new Set(prev) : new Set<string>();
        newItems.forEach((m) => next.add(m.id));
        return next;
      });
      setActiveTab("library");
      refetch();
    }

    setUploading(false);
  }

  function confirmSelection() {
    const picked = items.filter((m) => selected.has(m.id));
    onSelect(picked);
    onClose();
  }

  const filtered =
    accept === "images" ? items.filter((m) => isImage(m.mimeType)) : items;

  const firstSelected = filtered.find((m) => selected.has(m.id));

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className="flex h-[calc(100vh-4rem)] w-[calc(100vw-4rem)] max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-w-none"
        showCloseButton={false}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center gap-3 border-b px-5 py-3">
          <DialogTitle className="flex-1 text-sm font-semibold">
            Media library
          </DialogTitle>

          <div className="flex gap-1 rounded-lg bg-muted p-0.5">
            {(canUpload
              ? (["library", "upload"] as const)
              : (["library"] as const)
            ).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "rounded-md px-5 py-1.5 text-sm font-medium capitalize transition-colors",
                  activeTab === tab
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 overflow-hidden">
          <div className="flex flex-1 flex-col overflow-hidden">
            {activeTab === "library" ? (
              <>
                <div className="shrink-0 border-b px-4 py-2.5">
                  <div className="flex items-center gap-2 rounded-md bg-muted px-3 py-2">
                    <Search className="size-3.5 shrink-0 text-muted-foreground" />
                    <input
                      placeholder="Search files…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                    />
                    {isLoading && (
                      <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                  {filtered.length === 0 && !isLoading ? (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
                      <ImageIcon className="size-8" />
                      <p className="text-sm">No files found</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-3 md:grid-cols-4 lg:grid-cols-6">
                      {filtered.map((item) => {
                        const isSelected = selected.has(item.id);
                        const isImg = isImage(item.mimeType);

                        return (
                          <div
                            key={item.id}
                            onClick={() => toggle(item.id)}
                            className={cn(
                              "group relative aspect-square cursor-pointer overflow-hidden rounded-lg border bg-muted transition-colors",
                              isSelected
                                ? "border-primary ring-2 ring-primary"
                                : "hover:border-muted-foreground/40",
                            )}
                          >
                            {isImg ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.url}
                                alt={item.fileName}
                                loading="lazy"
                                className="block h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2">
                                <File className="size-6 text-muted-foreground" />
                                <span className="break-all text-center text-[10px] leading-tight text-muted-foreground">
                                  {item.fileName.slice(0, 20)}
                                </span>
                              </div>
                            )}

                            {isSelected && (
                              <div className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-primary">
                                <Check
                                  className="size-3 text-primary-foreground"
                                  strokeWidth={3}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {filtered.length >= limit && (
                    <div className="mt-4 flex justify-center">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isLoading}
                        onClick={() => setLimit((l) => l + PAGE_SIZE)}
                      >
                        {isLoading ? "Loading…" : "Load more"}
                      </Button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-5 p-8">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    handleFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileRef.current?.click()}
                  className={cn(
                    "w-full max-w-sm cursor-pointer rounded-xl border-2 border-dashed px-8 py-12 text-center transition-colors",
                    dragOver
                      ? "border-primary bg-primary/5"
                      : "border-border bg-muted/40 hover:border-muted-foreground/40",
                  )}
                >
                  <Upload
                    className={cn(
                      "mx-auto mb-3 size-8",
                      dragOver ? "text-primary" : "text-muted-foreground",
                    )}
                  />
                  <p className="mb-1 text-sm font-medium">
                    Drop files here or click to browse
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {accept === "images"
                      ? "PNG, JPG, GIF, WebP, SVG"
                      : "Any file type"}
                  </p>
                </div>

                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  accept={accept === "images" ? "image/*" : undefined}
                  className="hidden"
                  onChange={(e) =>
                    e.target.files && handleFiles(e.target.files)
                  }
                />

                {Object.keys(uploadProgress).length > 0 && (
                  <div className="w-full max-w-sm">
                    {Object.entries(uploadProgress).map(([name, status]) => (
                      <div
                        key={name}
                        className="flex items-center gap-2.5 border-b py-1.5 text-sm last:border-b-0"
                      >
                        {(status === "preparing" || status === "pending") && (
                          <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />
                        )}
                        {status === "done" && (
                          <Check className="size-3.5 shrink-0 text-green-600" />
                        )}
                        {status === "error" && (
                          <X className="size-3.5 shrink-0 text-destructive" />
                        )}
                        <span className="flex-1 truncate">{name}</span>
                        <span className="text-xs text-muted-foreground">
                          {status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Details sidebar */}
          <div className="hidden w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l p-5 md:flex">
            {firstSelected ? (
              <>
                {isImage(firstSelected.mimeType) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={firstSelected.url}
                    alt={firstSelected.fileName}
                    className="aspect-square w-full rounded-lg border bg-muted object-contain"
                  />
                ) : (
                  <div className="flex aspect-square w-full items-center justify-center rounded-lg border bg-muted">
                    <File className="size-9 text-muted-foreground" />
                  </div>
                )}

                <div className="flex flex-col gap-2.5">
                  {(
                    [
                      ["Name", firstSelected.fileName],
                      ["Type", firstSelected.mimeType],
                      ...(firstSelected.size
                        ? [["Size", formatBytes(firstSelected.size)]]
                        : []),
                      [
                        "Date",
                        new Date(firstSelected.createdAt).toLocaleDateString(),
                      ],
                    ] as [string, string][]
                  ).map(([label, value]) => (
                    <div key={label}>
                      <p className="mb-0.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                        {label}
                      </p>
                      <p className="break-all text-sm">{value}</p>
                    </div>
                  ))}
                </div>

                {selected.size > 1 && (
                  <p className="text-xs text-muted-foreground">
                    +{selected.size - 1} more selected
                  </p>
                )}
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground">
                <ImageIcon className="size-7" />
                <p className="text-center text-xs">
                  Select a file to see details
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t px-5 py-3">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={confirmSelection}
            disabled={selected.size === 0 || uploading}
          >
            {selected.size === 0
              ? "Select"
              : `Select ${selected.size} file${selected.size > 1 ? "s" : ""}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

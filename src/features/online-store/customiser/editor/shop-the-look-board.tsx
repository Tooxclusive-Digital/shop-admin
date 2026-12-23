/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import { Plus, Trash2 } from "lucide-react";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { Button } from "@/shared/ui/button";
import {
  MediaLibrary,
  type MediaItem,
} from "@/features/content/files/ui/media-library";
import {
  ProductPicker,
  ProductThumb,
} from "@/features/marketing/campaigns/email-builder/ui/product-picker";
import { LabeledInput, LabeledSwitch } from "../helpers/helpers";
import { LookPhoto } from "./look-photo";
import { ProductField, productLabel, type SavedProduct } from "./product-field";

const TYPE = "shopTheLook";
const MAX_LOOKS = 3;
const MAX_PRODUCTS = 6;

type LookItem = SavedProduct & { note?: string; x?: number; y?: number };

const hasDot = (i: LookItem): i is LookItem & { x: number; y: number } =>
  typeof i.x === "number" && typeof i.y === "number";

/** Where a new dot starts: down the middle, clear of the last one. */
const startAt = (n: number) => ({ x: 50, y: 20 + ((n * 14) % 70) });

/**
 * Shop the look: one photo and the products in it, bought together or
 * one by one. For any shop with a photo of several things at once.
 */
export function ShopTheLookBoard({
  sections,
  autosaveSections,
}: {
  sections: any[];
  autosaveSections: (next: any[], opts?: { debounceMs?: number }) => void;
}) {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const [pickingFor, setPickingFor] = React.useState<number | null>(null);

  const indexes = sections
    .map((s, i) => (s?.type === TYPE ? i : -1))
    .filter((i) => i >= 0);

  const patch = (i: number, changes: any, debounceMs?: number) =>
    autosaveSections(
      sections.map((s, j) => (j === i ? { ...s, ...changes } : s)),
      debounceMs === undefined ? undefined : { debounceMs },
    );

  const add = () =>
    // Hidden until it has a photo and a product: there is nothing to
    // draw before that.
    autosaveSections(
      [
        ...sections,
        {
          id: crypto.randomUUID(),
          type: TYPE,
          enabled: false,
          title: "Shop the look",
          subtitle: "",
          image: { src: "", alt: "" },
          items: [],
        },
      ],
      { debounceMs: 0 },
    );

  const pickImage = (media: MediaItem[]) => {
    const url = media[0]?.url;
    if (url && pickingFor != null)
      patch(
        pickingFor,
        // A new photo has its own shape; the old one's would misplace dots.
        { image: { src: url, alt: sections[pickingFor]?.title ?? "" } },
        0,
      );
    setPickingFor(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">Shop the look</div>
          <div className="mt-1 text-xs text-muted-foreground">
            One photo and the products in it, with a button to add them all
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={indexes.length >= MAX_LOOKS}
          onClick={add}
        >
          <Plus className="size-4" />
          Add
        </Button>
      </div>

      {indexes.map((i, n) => {
        const s = sections[i];
        const items: LookItem[] = Array.isArray(s.items) ? s.items : [];
        const photo: string = s.image?.src ?? "";
        const ready = !!photo && items.length > 0;
        const setItem = (k: number, changes: LookItem, debounceMs?: number) =>
          patch(
            i,
            {
              items: items.map((it, x) =>
                x === k ? { ...it, ...changes } : it,
              ),
            },
            debounceMs,
          );

        return (
          <motion.div
            key={s.id ?? `${TYPE}-${n}`}
            layout
            transition={{ type: "spring", stiffness: 500, damping: 38 }}
            className="space-y-3 rounded-lg border bg-card p-3.5 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium text-muted-foreground">
                Look {n + 1}
                <span className="font-normal">
                  {" "}
                  · move it under Homepage order
                </span>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7 text-muted-foreground hover:text-destructive"
                aria-label={`Remove look ${n + 1}`}
                onClick={() =>
                  autosaveSections(
                    sections.filter((_, j) => j !== i),
                    { debounceMs: 0 },
                  )
                }
              >
                <Trash2 className="size-4" />
              </Button>
            </div>

            <LabeledSwitch
              label="Show on homepage"
              description={
                ready ? undefined : "Choose a photo and a product first."
              }
              checked={s.enabled !== false && ready}
              disabled={!ready}
              onCheckedChange={(v) => patch(i, { enabled: v }, 0)}
            />

            <LabeledInput
              label="Title"
              value={s.title ?? ""}
              onChange={(v) => patch(i, { title: v })}
            />
            <LabeledInput
              label="Subtitle"
              value={s.subtitle ?? ""}
              placeholder="Optional"
              onChange={(v) => patch(i, { subtitle: v })}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs font-medium">Photo</div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setPickingFor(i)}
                >
                  {photo ? "Change photo" : "Choose photo"}
                </Button>
              </div>
              {photo ? (
                <LookPhoto
                  key={photo}
                  src={photo}
                  dots={items.flatMap((it, k) =>
                    hasDot(it)
                      ? [{ key: k, label: productLabel(it), x: it.x, y: it.y }]
                      : [],
                  )}
                  onMove={(k, at, ratio) =>
                    patch(
                      i,
                      {
                        image: { ...s.image, ratio },
                        items: items.map((it, x) =>
                          x === k ? { ...it, ...at } : it,
                        ),
                      },
                      300,
                    )
                  }
                />
              ) : null}
              {photo && items.some(hasDot) ? (
                <div className="text-[12px] text-muted-foreground">
                  Drag each number onto its product in the photo.
                </div>
              ) : null}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium">Products</div>
              {items.map((it, k) => (
                <div
                  key={`${it.productSlug}-${k}`}
                  className="space-y-2 rounded-md border p-2.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-4 shrink-0 text-center text-xs font-semibold tabular-nums">
                      {k + 1}
                    </span>
                    <ProductThumb
                      imageUrl={it.productImage}
                      name={productLabel(it)}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {productLabel(it)}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={() =>
                        setItem(
                          k,
                          hasDot(it)
                            ? { x: undefined, y: undefined }
                            : startAt(k),
                          0,
                        )
                      }
                    >
                      {hasDot(it) ? "Hide dot" : "Show dot"}
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7 text-muted-foreground hover:text-destructive"
                      aria-label={`Remove ${productLabel(it)}`}
                      onClick={() =>
                        patch(i, { items: items.filter((_, x) => x !== k) }, 0)
                      }
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                  <LabeledInput
                    label="Note"
                    value={it.note ?? ""}
                    placeholder="Optional, such as the size or colour shown"
                    onChange={(v) => setItem(k, { note: v })}
                  />
                </div>
              ))}
              {items.length < MAX_PRODUCTS ? (
                <ProductPicker
                  storeId={activeStoreId}
                  onPick={(p) => {
                    if (items.some((it) => it.productSlug === p.slug)) return;
                    patch(
                      i,
                      {
                        items: [
                          ...items,
                          {
                            productSlug: p.slug,
                            productName: p.name,
                            productImage: p.imageUrl ?? "",
                            note: "",
                            ...startAt(items.length),
                          },
                        ],
                      },
                      0,
                    );
                  }}
                >
                  <Button type="button" size="sm" variant="outline">
                    <Plus className="size-4" />
                    Add product
                  </Button>
                </ProductPicker>
              ) : null}
            </div>

            <ProductField
              label="Sold as a bundle"
              hint="If you have a bundle of these products, choose it and the button sells the bundle at its own price."
              value={{
                productSlug: s.bundleSlug,
                productName: s.bundleName,
                productImage: s.bundleImage,
              }}
              onChange={(p) =>
                patch(
                  i,
                  {
                    bundleSlug: p.productSlug,
                    bundleName: p.productName,
                    bundleImage: p.productImage,
                  },
                  0,
                )
              }
            />
          </motion.div>
        );
      })}

      <MediaLibrary
        open={pickingFor != null}
        onClose={() => setPickingFor(null)}
        onSelect={pickImage}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />
    </div>
  );
}

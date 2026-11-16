"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Check, Loader2, X } from "lucide-react";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { cn } from "@/lib/utils";
import { useProductImages } from "../hooks/use-product-images";
import { useOptionValueImages } from "../hooks/use-option-value-images";
import type { ProductOptionValue } from "../api/product-options.api";

const DND_TYPE = "colour-gallery-image";

type Props = {
  open: boolean;
  productId: string;
  /** The values of the option that drives the gallery — usually Colour. */
  optionValues: ProductOptionValue[];
  optionName: string;
  initialOptionValueId?: string | null;
  onClose: () => void;
};

function moveItem<T>(arr: T[], from: number, to: number): T[] {
  const next = [...arr];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

type ChosenImage = { id: string; url: string; altText: string | null };

/**
 * One tile in the ordered strip. Same react-dnd shape as the collections
 * reorder list, so the interaction a merchant already knows from
 * Collections behaves identically here.
 */
function OrderedTile({
  item,
  index,
  moveTile,
  onRemove,
  isFirst,
}: {
  item: ChosenImage;
  index: number;
  moveTile: (from: number, to: number) => void;
  onRemove: (id: string) => void;
  isFirst: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  const [{ isDragging }, drag] = useDrag(
    () => ({
      type: DND_TYPE,
      item: { index, id: item.id },
      collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    }),
    [index, item.id],
  );

  const [{ isOver }, drop] = useDrop(
    () => ({
      accept: DND_TYPE,
      hover: (dragItem: { index: number; id: string }) => {
        if (!ref.current) return;
        if (dragItem.index === index) return;
        moveTile(dragItem.index, index);
        dragItem.index = index;
      },
      collect: (monitor) => ({ isOver: monitor.isOver({ shallow: true }) }),
    }),
    [index, moveTile],
  );

  const dragDropRef = useCallback(
    (node: HTMLDivElement | null) => {
      ref.current = node;
      drag(drop(node));
    },
    [drag, drop],
  );

  return (
    <div
      ref={dragDropRef}
      className={cn(
        "relative h-14 w-14 shrink-0 cursor-grab overflow-hidden rounded-md border-2",
        isOver ? "border-primary" : "border-border",
        isDragging ? "opacity-50" : "",
      )}
      title="Drag to reorder"
    >
      <Image
        src={item.url}
        alt={item.altText ?? "Product photo"}
        fill
        className="object-cover"
      />

      {/* The first tile is this colour's hero — it becomes the swatch
          thumbnail, so it is worth saying out loud rather than leaving
          the merchant to discover it. */}
      {isFirst ? (
        <span className="absolute inset-x-0 bottom-0 bg-primary/90 text-center text-[10px] font-medium leading-tight text-primary-foreground">
          Main
        </span>
      ) : null}

      <button
        type="button"
        onClick={() => onRemove(item.id)}
        className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
        aria-label="Remove from this colour"
      >
        <X className="h-2.5 w-2.5" />
      </button>
    </div>
  );
}

/**
 * "Which photos belong to this colour?" — picks several of the
 * product's photos and orders them, so selecting that colour on the
 * storefront shows its own gallery rather than one image.
 *
 * Sibling to BulkAssignImageDialog, which assigns ONE photo to every
 * variant of a colour (the swatch thumbnail). This is the gallery; that
 * is the thumbnail. They write to different places and neither replaces
 * the other.
 */
export function ColourGalleryDialog({
  open,
  productId,
  optionValues,
  optionName,
  initialOptionValueId,
  onClose,
}: Props) {
  const [valueId, setValueId] = useState<string>(
    initialOptionValueId ?? optionValues[0]?.id ?? "",
  );

  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? onClose() : null)}>
      <DialogContent className="sm:max-w-[680px]">
        {/* Keyed on the selected value: switching colour remounts the
            editor so it re-seeds from that colour's saved list, instead
            of syncing across in an effect — which the React Compiler
            rejects, and which would be wrong anyway since each value has
            its own list. */}
        <ValueEditor
          key={valueId}
          productId={productId}
          optionValues={optionValues}
          optionName={optionName}
          valueId={valueId}
          onValueChange={setValueId}
          onClose={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}

function ValueEditor({
  productId,
  optionValues,
  optionName,
  valueId,
  onValueChange,
  onClose,
}: {
  productId: string;
  optionValues: ProductOptionValue[];
  optionName: string;
  valueId: string;
  onValueChange: (next: string) => void;
  onClose: () => void;
}) {
  const { images } = useProductImages(productId);
  const { imagesByValue, save } = useOptionValueImages(productId);

  const [chosen, setChosen] = useState<ChosenImage[]>(() =>
    (imagesByValue[valueId] ?? []).map((img) => ({
      id: img.id,
      url: img.src,
      altText: img.alt,
    })),
  );

  const chosenIds = useMemo(() => new Set(chosen.map((c) => c.id)), [chosen]);

  const toggle = (img: { id: string; url: string; altText: string | null }) => {
    setChosen((prev) =>
      prev.some((c) => c.id === img.id)
        ? prev.filter((c) => c.id !== img.id)
        : [...prev, img],
    );
  };

  const moveTile = useCallback((from: number, to: number) => {
    setChosen((prev) => moveItem(prev, from, to));
  }, []);

  const handleSave = async () => {
    if (!valueId) return;
    try {
      await save.mutateAsync({
        optionValueId: valueId,
        imageIds: chosen.map((c) => c.id),
      });
      const label =
        optionValues.find((v) => v.id === valueId)?.value ?? "this option";
      toast.success(
        chosen.length
          ? `${chosen.length} photo${chosen.length === 1 ? "" : "s"} set for ${label}`
          : `Photos cleared for ${label}`,
      );
      onClose();
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : "Could not save these photos";
      toast.error(message);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Set {optionName.toLowerCase()} gallery</DialogTitle>
        <DialogDescription>
          Pick the photos that belong to this {optionName.toLowerCase()} — the
          storefront shows them as the gallery when a shopper selects it. Leave
          it empty and the product&apos;s own photos are used.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            {optionName}
          </label>
          <Select value={valueId} onValueChange={onValueChange}>
            <SelectTrigger>
              <SelectValue
                placeholder={`Select a ${optionName.toLowerCase()}`}
              />
            </SelectTrigger>
            <SelectContent>
              {optionValues.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.value}
                  {imagesByValue[v.id]?.length
                    ? ` · ${imagesByValue[v.id].length}`
                    : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {chosen.length > 0 ? (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Gallery order · drag to rearrange
            </label>
            <DndProvider backend={HTML5Backend}>
              <div className="flex flex-wrap gap-1.5 rounded-lg border bg-muted/30 p-2">
                {chosen.map((item, idx) => (
                  <OrderedTile
                    key={item.id}
                    item={item}
                    index={idx}
                    moveTile={moveTile}
                    onRemove={(id) =>
                      setChosen((prev) => prev.filter((c) => c.id !== id))
                    }
                    isFirst={idx === 0}
                  />
                ))}
              </div>
            </DndProvider>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Product photos
          </label>
          {images.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No photos on this product yet — upload some first.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {images.map((img) => {
                const isSelected = chosenIds.has(img.id);
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() =>
                      toggle({
                        id: img.id,
                        url: img.url,
                        altText: img.altText ?? null,
                      })
                    }
                    className={cn(
                      "relative h-14 w-14 shrink-0 overflow-hidden rounded-md border-2",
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
                      <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <DialogFooter className="mt-2">
        <Button type="button" variant="clean" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          onClick={handleSave}
          disabled={!valueId || save.isPending}
        >
          {save.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : null}
          Save photos
        </Button>
      </DialogFooter>
    </>
  );
}

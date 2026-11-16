/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { ChevronDown, GripVertical, Plus } from "lucide-react";
import { DeleteIconDialog } from "@/shared/ui/delete-dialog-icon";
import { ValueColourPicker } from "@/features/products/colors/ui/value-colour-picker";
import { ColourSwatchGrid } from "@/features/products/colors/ui/colour-swatch-grid";
import { useColors } from "@/features/products/colors/hooks/use-colors";
import { optionUsesPalette } from "../config/option-names";
import { toast } from "sonner";

/**
 * Editable list of a product's options and their values.
 *
 * The whole card used to carry the toggle handler, so every click inside
 * the open panel — the value input, the Add button, a delete dialog —
 * bubbled up and shut the accordion. The trigger is now the header
 * button alone, and the panel stops propagation.
 */
export const EditableOption = ({
  options,
  createOptionValue,
  updateOptionValue,
  deleteOptionDisabled,
  deleteValueDisabled,
}: {
  options: any[];
  createOptionValue: any;
  updateOptionValue?: any;
  deleteOptionDisabled?: boolean;
  deleteValueDisabled?: boolean;
  productId: string;
}) => {
  const [openOptionId, setOpenOptionId] = useState<string | null>(null);

  // Per-option input, so typing in one doesn't leak into another.
  const [newValueByOption, setNewValueByOption] = useState<
    Record<string, string>
  >({});

  // Colours picked from the palette, per option, awaiting Add.
  const [pickedColorsByOption, setPickedColorsByOption] = useState<
    Record<string, string[]>
  >({});

  const { data: palette } = useColors();

  const toggle = (optionId: string) => {
    setOpenOptionId((prev) => (prev === optionId ? null : optionId));
  };

  const setNewValue = (optionId: string, value: string) => {
    setNewValueByOption((prev) => ({ ...prev, [optionId]: value }));
  };

  const addValue = async (optionId: string) => {
    const typed = (newValueByOption[optionId] ?? "")
      // Comma-separated entry, same as the options builder — adding four
      // sizes should not mean four round trips through the form.
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);

    const pickedIds = pickedColorsByOption[optionId] ?? [];
    if (!typed.length && !pickedIds.length) return;

    const seen = new Set<string>();

    // Palette picks first — they arrive already mapped to a colour.
    for (const colorId of pickedIds) {
      const colour = palette?.find((c) => c.id === colorId);
      if (!colour || seen.has(colour.name.toLowerCase())) continue;
      seen.add(colour.name.toLowerCase());
      await createOptionValue.mutateAsync({
        optionId,
        value: colour.name,
        productColorId: colour.id,
      });
    }

    // A typed name that matches the palette still gets its swatch —
    // typing should not be the second-class path here either.
    for (const value of typed) {
      if (seen.has(value.toLowerCase())) continue;
      seen.add(value.toLowerCase());
      const match = palette?.find(
        (c) => c.name.toLowerCase() === value.toLowerCase(),
      );
      await createOptionValue.mutateAsync({
        optionId,
        value: match?.name ?? value,
        productColorId: match?.id,
      });
    }

    setNewValue(optionId, "");
    setPickedColorsByOption((prev) => ({ ...prev, [optionId]: [] }));
  };

  const isBusy = !!createOptionValue?.isPending;

  return (
    <div className="space-y-2">
      {options.map((opt) => {
        const isOpen = openOptionId === opt.id;
        const inputVal = newValueByOption[opt.id] ?? "";
        const valueCount = opt.values?.length ?? 0;
        // Colour, or an option the merchant named (Shade): its values
        // can take a palette colour, which the storefront shows.
        const isColourOption = optionUsesPalette(opt.name);

        return (
          <div
            key={opt.id}
            className={cn(
              "overflow-hidden rounded-lg border transition-colors",
              isOpen ? "border-primary/30 bg-muted/20" : "border-border",
            )}
          >
            {/* HEADER — the only thing that toggles. */}
            <div className="flex items-center gap-2 px-3 py-2.5">
              <GripVertical className="size-4 shrink-0 cursor-grab text-muted-foreground/60" />

              <button
                type="button"
                onClick={() => toggle(opt.id)}
                disabled={isBusy}
                aria-expanded={isOpen}
                className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-not-allowed"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {opt.name}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {valueCount} value{valueCount === 1 ? "" : "s"}
                  </span>
                </span>

                {/* A preview of the values, so a closed row still says
                    what is in it. Swatches where the palette gives us a
                    hex, plain chips otherwise. */}
                {!isOpen && valueCount > 0 && (
                  <span className="ml-auto hidden items-center gap-1 sm:flex">
                    {opt.values.slice(0, 6).map((v: any) =>
                      v.color?.hex ? (
                        <span
                          key={v.id}
                          title={v.value}
                          style={{ backgroundColor: v.color.hex }}
                          className="size-5 shrink-0 rounded border border-border"
                        />
                      ) : (
                        <span
                          key={v.id}
                          className="rounded border border-border bg-background px-1.5 py-0.5 text-[12px] text-muted-foreground"
                        >
                          {v.value}
                        </span>
                      ),
                    )}
                    {valueCount > 6 && (
                      <span className="text-[12px] text-muted-foreground">
                        +{valueCount - 6}
                      </span>
                    )}
                  </span>
                )}
              </button>

              <ChevronDown
                aria-hidden
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                  isOpen && "rotate-180",
                )}
              />

              <DeleteIconDialog
                endpoint={`/api/catalog/options/${opt.id}`}
                refetchKey="product-options"
                successMessage="Option deleted"
                title={`Delete ${opt.name}?`}
                description={
                  valueCount
                    ? `This deletes the option and all ${valueCount} of its values.`
                    : "This deletes the option."
                }
                disabled={deleteOptionDisabled || isBusy}
                // Icon, not the word "Remove" — matches the values
                // below it, and keeps the header row compact.
                useIconButton
              />
            </div>

            {/* PANEL — stops propagation so nothing in here closes the row. */}
            <div
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "grid transition-[grid-template-rows] duration-200 ease-out",
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <div className="overflow-hidden">
                <div className="space-y-4 border-t border-border px-3 py-3">
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      Values
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {valueCount ? (
                        opt.values.map((v: any) => (
                          <span
                            key={v.id}
                            className="flex items-center gap-1.5 rounded-md border border-border bg-background py-1 pl-1.5 pr-1 text-sm"
                          >
                            {/* Colour options get a picker so a value
                                created before the palette existed can be
                                mapped to it in place. Everything else
                                just shows its text. */}
                            {isColourOption ? (
                              <ValueColourPicker
                                value={v.value}
                                currentColorId={v.productColorId}
                                disabled={isBusy || !updateOptionValue}
                                onPick={async (colorId) => {
                                  try {
                                    await updateOptionValue?.mutateAsync({
                                      valueId: v.id,
                                      productColorId: colorId,
                                    });
                                    toast.success(
                                      colorId
                                        ? `${v.value} mapped`
                                        : `${v.value} unmapped`,
                                    );
                                  } catch {
                                    toast.error("Could not set that colour.");
                                  }
                                }}
                              />
                            ) : null}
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
                          </span>
                        ))
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          No values yet.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      Add value
                    </p>

                    {/* Colour options can pick from the palette here too,
                        so a value added after the fact arrives mapped
                        rather than needing a second pass with the chip
                        picker above. */}
                    {isColourOption && (
                      <ColourSwatchGrid
                        selectedIds={pickedColorsByOption[opt.id] ?? []}
                        onChange={(ids) =>
                          setPickedColorsByOption((prev) => ({
                            ...prev,
                            [opt.id]: ids,
                          }))
                        }
                        disabled={isBusy}
                      />
                    )}

                    <div className="flex items-center gap-2">
                      <Input
                        value={inputVal}
                        onChange={(e) => setNewValue(opt.id, e.target.value)}
                        placeholder={
                          isColourOption
                            ? "…or type them: Bordeaux, Sage"
                            : "e.g. Small, Red, 500ml"
                        }
                        className="h-9"
                        disabled={isBusy}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter") return;
                          // Otherwise this submits the surrounding form.
                          e.preventDefault();
                          addValue(opt.id);
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        disabled={
                          isBusy ||
                          (!inputVal.trim() &&
                            !(pickedColorsByOption[opt.id] ?? []).length)
                        }
                        onClick={() => addValue(opt.id)}
                        className="h-9 shrink-0"
                      >
                        <Plus className="size-4" />
                        Add
                      </Button>
                    </div>
                    <p className="text-[12px] text-muted-foreground">
                      Separate multiple values with commas.
                    </p>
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

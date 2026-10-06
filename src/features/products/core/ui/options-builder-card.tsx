/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState } from "react";
import { ColourSwatchGrid } from "@/features/products/colors/ui/colour-swatch-grid";
import { useColors } from "@/features/products/colors/hooks/use-colors";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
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
import { Checkbox } from "@/shared/ui/checkbox";
import { useProductOptions } from "../hooks/use-product-options";
import { EditableOption } from "./edit-options";
import InfoTooltip from "@/shared/ui/info-tool-tip";
import { OPTION_PRESETS } from "../config/option-names";

/** Picked in the name list to type a name of your own: Shade, Length, Scent. */
const CUSTOM = "Custom";
const NAME_CHOICES = [...OPTION_PRESETS, CUSTOM] as const;

const CreateOptionSchema = z
  .object({
    preset: z.enum(NAME_CHOICES, { message: "Select a valid option name" }),
    customName: z.string().trim().max(30, "Keep the name under 30 characters."),
    // Colour options select from the palette instead of typing values, so
    // the CSV field is only required for everything else.
    valuesCsv: z.string(),
  })
  .refine((v) => v.preset !== CUSTOM || v.customName.length > 0, {
    path: ["customName"],
    message: "Name the option, e.g. Shade.",
  });

type CreateOptionValues = z.infer<typeof CreateOptionSchema>;

export function OptionsBuilderCard({ productId }: { productId: string }) {
  const {
    options,
    isLoading,
    createOption,
    createOptionValue,
    updateOptionValue,
    generateVariants,
  } = useProductOptions(productId);

  const [generateError, setGenerateError] = useState<string | null>(null);
  const [selectedColorIds, setSelectedColorIds] = useState<string[]>([]);
  // A custom option's values can be colours too: foundation shades.
  const [customUsesPalette, setCustomUsesPalette] = useState(false);
  const { data: palette } = useColors();

  const form = useForm<CreateOptionValues>({
    resolver: zodResolver(CreateOptionSchema),
    defaultValues: {
      preset: "Size",
      customName: "",
      valuesCsv: "",
    },
  });

  const preset = form.watch("preset");
  const usesPalette =
    preset === "Color" || (preset === CUSTOM && customUsesPalette);

  const canGenerate = useMemo(() => {
    return options.some((o) => (o.values?.length ?? 0) > 0);
  }, [options]);

  const onCreateOption = async (v: CreateOptionValues) => {
    const name = v.preset === CUSTOM ? v.customName.trim() : v.preset;
    if (
      options.some(
        (o) => (o.name ?? "").trim().toLowerCase() === name.toLowerCase(),
      )
    ) {
      form.setError(v.preset === CUSTOM ? "customName" : "preset", {
        message: `This product already has a ${name} option. Add values to it below.`,
      });
      return;
    }

    const created = await createOption.mutateAsync({ name });

    const optionId = created?.id ?? created?.data?.id;
    if (!optionId) throw new Error("Option created but no id returned");

    const typed = v.valuesCsv
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

    if (usesPalette) {
      // The value stored is always the colour's name — it is what the
      // customer reads in the cart and on the invoice, and what the
      // storefront falls back to if the palette entry is ever removed.
      // The id carries the hex.
      const picked = selectedColorIds
        .map((id) => palette?.find((c) => c.id === id))
        .filter(Boolean);

      // A typed name that matches the palette still gets its swatch —
      // typing should not be the second-class path. Anything unmatched
      // is created as a plain value and falls back to the storefront's
      // name-matching guess, exactly as it does today.
      const matched = typed.map((name) => ({
        name,
        colour: palette?.find(
          (c) => c.name.toLowerCase() === name.toLowerCase(),
        ),
      }));

      const seen = new Set<string>();
      for (const colour of picked) {
        if (!colour || seen.has(colour.name.toLowerCase())) continue;
        seen.add(colour.name.toLowerCase());
        await createOptionValue.mutateAsync({
          optionId,
          value: colour.name,
          productColorId: colour.id,
        });
      }

      for (const { name, colour } of matched) {
        if (seen.has(name.toLowerCase())) continue;
        seen.add(name.toLowerCase());
        await createOptionValue.mutateAsync({
          optionId,
          value: colour?.name ?? name,
          productColorId: colour?.id,
        });
      }
    } else {
      for (const value of typed) {
        await createOptionValue.mutateAsync({ optionId, value });
      }
    }

    setSelectedColorIds([]);
    setCustomUsesPalette(false);
    form.reset({ preset: "Size", customName: "", valuesCsv: "" });
  };

  const onGenerate = async () => {
    setGenerateError(null);

    if (!canGenerate) {
      setGenerateError("Add at least one option with values.");
      return;
    }

    try {
      await generateVariants.mutateAsync();
    } catch (e: any) {
      setGenerateError(e?.message ?? "Failed to generate variants");
    }
  };

  return (
    // A fragment would leave these two as separate children of the page's
    // space-y; wrapping keeps the card and the option list spaced as one
    // block regardless of what renders around them.
    <div className="space-y-4">
      <div className="space-y-4 rounded-lg border p-4">
        {/* Create option + values */}
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onCreateOption)}
            className="space-y-3"
          >
            {/* A preset, or Custom to type a name of your own */}
            <FormField
              control={form.control}
              name="preset"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Option name</FormLabel>
                  <FormControl>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select option" />
                      </SelectTrigger>
                      <SelectContent>
                        {OPTION_PRESETS.map((p) => (
                          <SelectItem key={p} value={p}>
                            {p}
                          </SelectItem>
                        ))}
                        <SelectItem value={CUSTOM}>Custom name…</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {preset === CUSTOM && (
              <>
                <FormField
                  control={form.control}
                  name="customName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. Shade, Length, Scent"
                          maxLength={30}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={customUsesPalette}
                    onCheckedChange={(c) => setCustomUsesPalette(c === true)}
                  />
                  Pick values from your colour palette, for shades
                </label>
              </>
            )}

            {/* Colour options get the palette picker *in addition to* the
              text field, not instead of it. Typing "Bordeaux, Sage" is
              still the fastest way in for anyone who knows their
              colours; the picker is for browsing and for guaranteeing
              the swatch matches the palette. Either path works, and
              they combine. */}
            <FormField
              control={form.control}
              name="valuesCsv"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Values</FormLabel>
                  {usesPalette && (
                    <ColourSwatchGrid
                      selectedIds={selectedColorIds}
                      onChange={setSelectedColorIds}
                      disabled={
                        createOption.isPending || createOptionValue.isPending
                      }
                    />
                  )}
                  <FormControl>
                    <Input
                      placeholder={
                        usesPalette
                          ? "…or type them: Bordeaux, Sage, Navy"
                          : preset === CUSTOM
                            ? "e.g. 24 inch, 30 inch"
                            : "e.g. Small, Medium, Large"
                      }
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Add on the left, Generate on the right: one builds the
              options, the other turns them into rows, and pairing them
              puts the second step where the eye lands after the first. */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                type="submit"
                disabled={
                  createOption.isPending ||
                  createOptionValue.isPending ||
                  (usesPalette
                    ? selectedColorIds.length === 0 &&
                      !form.watch("valuesCsv")?.trim()
                    : !form.watch("valuesCsv")?.trim())
                }
              >
                {createOption.isPending ? "Adding..." : "Add option"}
              </Button>

              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onGenerate}
                  disabled={generateVariants.isPending || !canGenerate}
                >
                  {generateVariants.isPending
                    ? "Generating..."
                    : "Generate variants"}
                </Button>
                <span className="absolute -right-1.5 -top-1.5 z-10 [&_svg]:ml-0 [&_svg]:rounded-full [&_svg]:bg-background">
                  <InfoTooltip content="Creates one variant for every combination of the options above — three colours and two sizes gives six variants, each with its own price, stock and SKU. Run it again after adding an option or a value and only the missing combinations are added; nothing you have already priced is overwritten." />
                </span>
              </div>
            </div>
          </form>
        </Form>

        {generateError && (
          <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            {generateError}
          </div>
        )}
      </div>

      {/* Outside the card: the card is the form, and it should end at
          its buttons. Existing options are the result of using it, not
          part of it. */}
      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : options.length === 0 ? null : (
        <div className="space-y-3">
          {/* Names the section that follows — this list and the table
              it produces. */}
          <div className="pt-4">
            <h2 className="text-lg font-semibold tracking-tight">Variants</h2>
          </div>

          <EditableOption
            options={options}
            createOptionValue={createOptionValue}
            updateOptionValue={updateOptionValue}
            productId={productId}
            deleteOptionDisabled={
              createOption.isPending || createOptionValue.isPending
            }
            deleteValueDisabled={
              createOption.isPending || createOptionValue.isPending
            }
          />
        </div>
      )}
    </div>
  );
}

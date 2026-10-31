"use client";

import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  RegionPicker,
  homeCountryFromCurrency,
  toPickedRegion,
} from "./region-picker";

import {
  useGetShippingOptions,
  useCreateShippingOption,
  useUpdateShippingOption,
  useDeleteShippingOption,
  useToggleShippingOption,
  type ShippingOption,
  type ShippingOptionInput,
} from "../hooks/use-shipping-options";
import { shippingOptionColumns } from "./shipping-option-columns";
import { ShippingOptionMobileRow } from "./shipping-option-mobile-row";
import { useFormatMoney } from "@/shared/utils/format-money";
import { extractErrorMessage } from "@/shared/utils/error-handler";

import { FormSheet } from "@/shared/ui/form-sheet";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Switch } from "@/shared/ui/switch";
import { DataTable } from "@/shared/ui/data-table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { FilterChips } from "@/shared/ui/filter-chips";
import {
  SHIPPING_TAB_CHIPS,
  type ShippingTab,
} from "@/features/fulfillment/shipping-tabs";
import { FaPlus, FaXmark } from "react-icons/fa6";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useShippingPermissions } from "@/features/fulfillment/hooks/use-shipping-permissions";

// ── Schema ────────────────────────────────────────────────────────────────────

// The API accepts at most 20 bands, the "heavier" band included.
const MAX_WEIGHT_BANDS = 20;

const isAmount = (v: string) =>
  v.trim() !== "" && !isNaN(Number(v)) && Number(v) >= 0;

const OptionSchema = z
  .object({
    name: z.string().min(1, "Name is required"),
    regions: z.array(
      z.object({ name: z.string(), countryCode: z.string().nullable() }),
    ),
    pricingMode: z.enum(["flat", "weight"]),
    price: z.string(),
    weightTiers: z.array(
      z.object({ maxWeightKg: z.string(), amount: z.string() }),
    ),
    hasHeavierBand: z.boolean(),
    heavierAmount: z.string(),
    freeShippingEnabled: z.boolean(),
    freeShippingThreshold: z.string(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });

    if (v.pricingMode === "flat") {
      if (!isAmount(v.price)) issue(["price"], "Enter a fee of 0 or more");
    } else {
      if (v.weightTiers.length === 0 && !v.hasHeavierBand) {
        issue(["weightTiers"], "Add at least one weight band");
      }
      const seenGrams = new Set<number>();
      v.weightTiers.forEach((t, i) => {
        const grams = Math.round(Number(t.maxWeightKg) * 1000);
        if (t.maxWeightKg.trim() === "" || isNaN(grams) || grams <= 0) {
          issue(["weightTiers", i, "maxWeightKg"], "Enter a weight above 0");
        } else if (seenGrams.has(grams)) {
          issue(["weightTiers", i, "maxWeightKg"], "Another band uses this");
        } else {
          seenGrams.add(grams);
        }
        if (!isAmount(t.amount)) {
          issue(["weightTiers", i, "amount"], "Enter a fee of 0 or more");
        }
      });
      if (v.hasHeavierBand && !isAmount(v.heavierAmount)) {
        issue(["heavierAmount"], "Enter a fee of 0 or more");
      }
    }

    if (v.freeShippingEnabled) {
      const n = Number(v.freeShippingThreshold);
      if (v.freeShippingThreshold.trim() === "" || isNaN(n) || n <= 0) {
        issue(["freeShippingThreshold"], "Enter an amount above 0");
      }
    }
  });

type OptionValues = z.infer<typeof OptionSchema>;

const EMPTY_BAND = { maxWeightKg: "", amount: "" };

const emptyValues = (): OptionValues => ({
  name: "",
  regions: [],
  pricingMode: "flat",
  price: "",
  // Pre-seeded so picking "By weight" shows a band to fill straight away.
  weightTiers: [EMPTY_BAND],
  hasHeavierBand: true,
  heavierAmount: "",
  freeShippingEnabled: false,
  freeShippingThreshold: "",
});

const plainNumber = (v: string | number) => String(Number(v));

function toFormValues(
  opt: ShippingOption,
  homeCountry: string | null,
): OptionValues {
  const tiers = opt.weightTiers ?? [];
  const capped = tiers
    .filter((t) => t.maxWeightGrams != null)
    .sort((a, b) => a.maxWeightGrams! - b.maxWeightGrams!);
  const heavier = tiers.find((t) => t.maxWeightGrams == null);
  const threshold =
    opt.freeShippingThreshold != null ? Number(opt.freeShippingThreshold) : 0;

  return {
    name: opt.name,
    regions: opt.states.map((name) =>
      toPickedRegion(name, opt.countryCode, homeCountry),
    ),
    pricingMode: opt.pricingMode ?? "flat",
    price: plainNumber(opt.price),
    weightTiers:
      tiers.length === 0
        ? [EMPTY_BAND]
        : capped.map((t) => ({
            maxWeightKg: String(t.maxWeightGrams! / 1000),
            amount: plainNumber(t.amount),
          })),
    hasHeavierBand: tiers.length === 0 || !!heavier,
    heavierAmount: heavier ? plainNumber(heavier.amount) : "",
    freeShippingEnabled: threshold > 0,
    freeShippingThreshold: threshold > 0 ? String(threshold) : "",
  };
}

function toShippingOptionInput(values: OptionValues): ShippingOptionInput {
  // The country comes from the regions picked. An option has one
  // countryCode, so a mix of countries (or only typed-in regions) saves
  // none and coverage goes by region name alone.
  const countries = new Set(
    values.regions.flatMap((r) => (r.countryCode ? [r.countryCode] : [])),
  );

  return {
    name: values.name,
    countryCode: countries.size === 1 ? [...countries][0] : null,
    states: [...new Set(values.regions.map((r) => r.name))],
    // In weight mode the flat fee is kept as-is so switching back restores it.
    price: Number(values.price) || 0,
    pricingMode: values.pricingMode,
    // Flat mode leaves stored bands alone for the same reason.
    weightTiers:
      values.pricingMode === "weight"
        ? [
            ...values.weightTiers.map((t) => ({
              maxWeightKg: Number(t.maxWeightKg),
              amount: Number(t.amount),
            })),
            ...(values.hasHeavierBand
              ? [{ maxWeightKg: null, amount: Number(values.heavierAmount) }]
              : []),
          ]
        : undefined,
    freeShippingThreshold: values.freeShippingEnabled
      ? Number(values.freeShippingThreshold)
      : null,
  };
}

const PRICING_CHOICES = [
  {
    value: "flat",
    title: "Flat fee",
    description: "Same fee for every order",
  },
  {
    value: "weight",
    title: "By weight",
    description: "Heavier orders cost more",
  },
] as const;

// ── Option form sheet ─────────────────────────────────────────────────────────

function OptionFormSheet({
  open,
  onClose,
  mode,
  initialValues,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  mode: "create" | "edit";
  initialValues?: ShippingOption | null;
  onSubmit: (values: OptionValues) => Promise<void>;
}) {
  const { activeStoreCurrency } = useStoreScope();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<OptionValues>({
    resolver: zodResolver(OptionSchema),
    defaultValues: emptyValues(),
  });

  const {
    fields: bandFields,
    append: appendBand,
    remove: removeBand,
  } = useFieldArray({ control: form.control, name: "weightTiers" });

  const homeCountry = useMemo(
    () => homeCountryFromCurrency(activeStoreCurrency),
    [activeStoreCurrency],
  );

  useEffect(() => {
    if (!open) return;
    form.reset(
      initialValues ? toFormValues(initialValues, homeCountry) : emptyValues(),
      { keepErrors: false },
    );
    setSubmitError(null);
  }, [open, initialValues, form, homeCountry]);

  const pricingMode = form.watch("pricingMode");
  const bands = form.watch("weightTiers");
  const hasHeavierBand = form.watch("hasHeavierBand");
  const freeShippingEnabled = form.watch("freeShippingEnabled");

  const heaviestKg = Math.max(
    0,
    ...bands.map((b) => Number(b.maxWeightKg)).filter((n) => n > 0),
  );
  const bandCount = bandFields.length + (hasHeavierBand ? 1 : 0);
  const bandsError =
    form.formState.errors.weightTiers?.message ??
    form.formState.errors.weightTiers?.root?.message;

  const handleSubmit = async (values: OptionValues) => {
    try {
      await onSubmit(values);
      setSubmitError(null);
      onClose();
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    }
  };

  return (
    <FormSheet
      open={open}
      title={mode === "edit" ? "Edit Shipping Option" : "Add Shipping Option"}
      description="Where this option delivers to and what it costs."
      submitLabel={mode === "edit" ? "Save Changes" : "Add Option"}
      onClose={onClose}
      onSubmit={form.handleSubmit(handleSubmit)}
      isSubmitting={form.formState.isSubmitting}
    >
      <Form {...form}>
        <div className="space-y-4">
        <FormField
          name="name"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Lagos Island, Nationwide" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          name="regions"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Delivers to</FormLabel>
              <RegionPicker
                value={field.value}
                onChange={field.onChange}
                homeCountry={homeCountry}
              />
              <p className="text-xs text-muted-foreground">
                {field.value.length === 0
                  ? "No regions picked, so shoppers in every state see this option. Pick regions to limit it."
                  : "Shoppers see this option when the state they enter at checkout is on this list."}
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          name="pricingMode"
          control={form.control}
          render={({ field }) => (
            <FormItem className="pt-2">
              <FormLabel>How do you charge for delivery?</FormLabel>
              <FormControl>
                <RadioGroup
                  value={field.value}
                  onValueChange={field.onChange}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                >
                  {PRICING_CHOICES.map((choice) => (
                    <Label
                      key={choice.value}
                      htmlFor={`pricing-mode-${choice.value}`}
                      className={cn(
                        "flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2.5 text-sm font-normal",
                        field.value === choice.value &&
                          "border-primary ring-1 ring-primary/30",
                      )}
                    >
                      <RadioGroupItem
                        value={choice.value}
                        id={`pricing-mode-${choice.value}`}
                        className="mt-0.5"
                      />
                      <span className="space-y-0.5 leading-snug">
                        <span className="block font-medium">
                          {choice.title}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {choice.description}
                        </span>
                      </span>
                    </Label>
                  ))}
                </RadioGroup>
              </FormControl>
            </FormItem>
          )}
        />

        {pricingMode === "flat" ? (
          <FormField
            name="price"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Delivery fee ({activeStoreCurrency})</FormLabel>
                <FormControl>
                  <Input type="number" min={0} placeholder="0.00" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-[1fr_1fr_2.5rem] gap-2 text-sm font-medium">
              <span>Order weight</span>
              <span>Delivery fee ({activeStoreCurrency})</span>
            </div>

            {bandFields.map((band, i) => (
              <div
                key={band.id}
                className="grid grid-cols-[1fr_1fr_2.5rem] items-start gap-2"
              >
                <FormField
                  name={`weightTiers.${i}.maxWeightKg`}
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step="any"
                          inputMode="decimal"
                          placeholder="2"
                          aria-label={`Band ${i + 1} weight limit in kg`}
                          leftIcon={<span className="text-sm">Up to</span>}
                          rightIcon={<span className="text-sm">kg</span>}
                          className="pl-14"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name={`weightTiers.${i}.amount`}
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          placeholder="0.00"
                          aria-label={`Band ${i + 1} delivery fee`}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 text-muted-foreground md:h-12"
                  onClick={() => removeBand(i)}
                  aria-label={`Remove band ${i + 1}`}
                >
                  <FaXmark className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}

            {hasHeavierBand && (
              <div className="grid grid-cols-[1fr_1fr_2.5rem] items-start gap-2">
                <div className="flex h-10 items-center rounded-md border border-dashed px-3 text-sm text-muted-foreground md:h-12">
                  {heaviestKg > 0 ? `Over ${heaviestKg} kg` : "Any weight"}
                </div>
                <FormField
                  name="heavierAmount"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          placeholder="0.00"
                          aria-label="Delivery fee for heavier orders"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 text-muted-foreground md:h-12"
                  onClick={() => form.setValue("hasHeavierBand", false)}
                  aria-label="Remove the band for heavier orders"
                >
                  <FaXmark className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}

            {bandsError && (
              <p className="text-sm text-destructive">{bandsError}</p>
            )}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={bandCount >= MAX_WEIGHT_BANDS}
                onClick={() => appendBand(EMPTY_BAND)}
              >
                <FaPlus className="mr-2 h-3 w-3" />
                Add weight band
              </Button>
              {!hasHeavierBand && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={bandCount >= MAX_WEIGHT_BANDS}
                  onClick={() => form.setValue("hasHeavierBand", true)}
                >
                  <FaPlus className="mr-2 h-3 w-3" />
                  Add a fee for heavier orders
                </Button>
              )}
            </div>

            {!hasHeavierBand && (
              <p className="text-xs text-amber-700">
                {heaviestKg > 0
                  ? `Customers can't pick this option if their order is over ${heaviestKg} kg.`
                  : "Customers can't pick this option if their order is too heavy."}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Uses the weight set on each product variant, multiplied by
              quantity. Products without a weight count as 0 kg.
            </p>
          </div>
        )}

        <FormField
          name="freeShippingEnabled"
          control={form.control}
          render={({ field }) => (
            <FormItem className="flex items-center justify-between gap-4 rounded-md border px-4 py-3">
              <div className="space-y-0.5">
                <FormLabel className="mb-0">
                  Free delivery on bigger orders
                </FormLabel>
                <p className="text-xs text-muted-foreground">
                  Waive this fee once the order reaches an amount you set.
                </p>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />

        {freeShippingEnabled && (
          <FormField
            name="freeShippingThreshold"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Free when the order is at least ({activeStoreCurrency})
                </FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    placeholder="200000"
                    {...field}
                  />
                </FormControl>
                <p className="text-xs text-muted-foreground">
                  Counts the items in the cart after discounts, not the
                  delivery fee.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {submitError && <p className="text-sm text-red-600">{submitError}</p>}
        </div>
      </Form>
    </FormSheet>
  );
}

// ── Main client ───────────────────────────────────────────────────────────────

export default function ShippingOptionsClient({
  tab,
  onTabChange,
}: {
  tab: ShippingTab;
  onTabChange: (t: ShippingTab) => void;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();

  const { data: options = [], isLoading } = useGetShippingOptions(
    session,
    axios,
    activeStoreId,
  );
  const { mutateAsync: create } = useCreateShippingOption(session, axios);
  const { mutateAsync: update } = useUpdateShippingOption(session, axios);
  const { mutateAsync: remove } = useDeleteShippingOption(session, axios);
  const { mutateAsync: toggle } = useToggleShippingOption(session, axios);
  const { permissions } = useAuthPermissions();
  const { canCreate, canUpdate, canDelete } =
    useShippingPermissions(permissions);

  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [selected, setSelected] = useState<ShippingOption | null>(null);
  // Asked before it goes: a delete from the row used to be instant.
  const [deleting, setDeleting] = useState<ShippingOption | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const openCreate = () => {
    setMode("create");
    setSelected(null);
    setModalOpen(true);
  };

  const openEdit = (opt: ShippingOption) => {
    setMode("edit");
    setSelected(opt);
    setModalOpen(true);
  };

  const handleSubmit = async (values: OptionValues) => {
    const payload = toShippingOptionInput(values);
    if (mode === "create") {
      await create({ storeId: activeStoreId!, ...payload, isActive: true });
      toast.success("Shipping option added");
    } else if (selected) {
      // No isActive here — editing shouldn't switch a paused option back on.
      await update({ id: selected.id, ...payload });
      toast.success("Shipping option updated");
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      await remove(deleting.id);
      toast.success("Option deleted");
      setDeleting(null);
    } catch {
      toast.error("Failed to delete");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggle = async (opt: ShippingOption) => {
    try {
      await toggle(opt.id);
    } catch {
      toast.error("Failed to update status");
    }
  };

  const columns = shippingOptionColumns({
    onEdit: openEdit,
    onDelete: setDeleting,
    onToggle: handleToggle,
    canUpdate,
    canDelete,
    money,
  });

  return (
    <>
      <DataTable
        columns={columns}
        data={isLoading ? [] : options}
        filterKey="name"
        filterPlaceholder="Search shipping options..."
        mobileRow={ShippingOptionMobileRow}
        onRowClick={canUpdate ? openEdit : undefined}
        tableMeta={{
          onEdit: openEdit,
          onDelete: setDeleting,
          onToggle: handleToggle,
          canUpdate,
          canDelete,
        }}
        emptyState={{
          title: "No shipping options yet",
          description:
            "Add shipping options that customers can choose at checkout.",
          action: canCreate ? (
            <Button size="sm" onClick={openCreate}>
              <FaPlus className="w-3 h-3 mr-2" />
              Add Option
            </Button>
          ) : undefined,
        }}
        toolbarLeft={
          <FilterChips<ShippingTab>
            value={tab}
            onChange={onTabChange}
            chips={SHIPPING_TAB_CHIPS}
            wrap={false}
            scrollable
          />
        }
        toolbarRight={
          canCreate ? (
            <Button onClick={openCreate}>
              <FaPlus className="w-3 h-3 mr-2" />
              Add Option
            </Button>
          ) : undefined
        }
      />

      <AlertDialog
        open={!!deleting}
        onOpenChange={(open) => !open && !isDeleting && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleting?.name ?? "option"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Customers can no longer choose it at checkout. To stop offering
              it for now, deactivate it instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(e) => {
                // Kept open until the delete lands, so a failure is seen.
                e.preventDefault();
                void handleDelete();
              }}
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <OptionFormSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        mode={mode}
        initialValues={selected}
        onSubmit={handleSubmit}
      />
    </>
  );
}

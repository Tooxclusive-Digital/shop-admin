"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { State } from "country-state-city";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  CountrySelect,
  StatesSelector,
  RegionsInput,
} from "@/shared/ui/country-state-select";

import {
  useGetShippingOptions,
  useCreateShippingOption,
  useUpdateShippingOption,
  useDeleteShippingOption,
  useToggleShippingOption,
  type ShippingOption,
} from "../hooks/use-shipping-options";
import { shippingOptionColumns } from "./shipping-option-columns";
import { ShippingOptionMobileRow } from "./shipping-option-mobile-row";
import { useFormatMoney } from "@/shared/utils/format-money";

import { FormModal } from "@/shared/ui/form-modal";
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
import { DataTable } from "@/shared/ui/data-table";
import { FilterChips } from "@/shared/ui/filter-chips";
import {
  SHIPPING_TAB_CHIPS,
  type ShippingTab,
} from "@/features/fulfillment/shipping-tabs";
import { FaPlus } from "react-icons/fa6";
import { toast } from "sonner";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useShippingPermissions } from "@/features/fulfillment/hooks/use-shipping-permissions";

// ── Schema ────────────────────────────────────────────────────────────────────

const OptionSchema = z.object({
  name: z.string().min(1, "Name is required"),
  price: z
    .string()
    .min(1, "Fee is required")
    .refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) >= 0, {
      message: "Must be a valid amount",
    }),
  countryCode: z.string().optional(),
  states: z.array(z.string()),
  area: z.string().optional(),
});

type OptionValues = z.infer<typeof OptionSchema>;

// ── Option form modal ─────────────────────────────────────────────────────────

function OptionFormModal({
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
    defaultValues: {
      name: "",
      price: "",
      countryCode: undefined,
      states: [],
      area: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset(
      initialValues
        ? {
            name: initialValues.name,
            price: initialValues.price.toString(),
            countryCode: initialValues.countryCode ?? undefined,
            states: initialValues.states,
            area: initialValues.area ?? "",
          }
        : { name: "", price: "", countryCode: undefined, states: [], area: "" },
      { keepErrors: false },
    );
    setSubmitError(null);
  }, [open, initialValues, form]);

  const areaValue = form.watch("area");
  const hasArea = !!areaValue?.trim();
  const countryCode = form.watch("countryCode");
  // Not every country has state/region data in the library (small nations,
  // territories, etc.) — fall back to free-text tags for those rather than
  // showing an empty picker.
  const countryStates = useMemo(
    () => (countryCode ? State.getStatesOfCountry(countryCode) : []),
    [countryCode],
  );
  const hasKnownStates = countryStates.length > 0;

  const handleSubmit = async (values: OptionValues) => {
    try {
      await onSubmit(values);
      setSubmitError(null);
      onClose();
    } catch {
      setSubmitError("Failed to save. Please try again.");
    }
  };

  return (
    <FormModal
      open={open}
      title={mode === "edit" ? "Edit Shipping Option" : "Add Shipping Option"}
      submitLabel={mode === "edit" ? "Save Changes" : "Add Option"}
      onClose={onClose}
      onSubmit={form.handleSubmit(handleSubmit)}
    >
      <Form {...form}>
        <div className="space-y-3">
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

        <div className="grid grid-cols-2 gap-4">
          <FormField
            name="countryCode"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Country</FormLabel>
                <CountrySelect
                  value={field.value}
                  onChange={(code) => {
                    field.onChange(code);
                    // Switching country invalidates any previously picked
                    // states/regions from a different country's list.
                    form.setValue("states", []);
                  }}
                  allowAny
                />
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="states"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Region{hasArea ? "" : "s"} covered</FormLabel>
                {countryCode && hasKnownStates ? (
                  <StatesSelector
                    countryCode={countryCode}
                    value={field.value}
                    onChange={field.onChange}
                    singleSelect={hasArea}
                  />
                ) : (
                  <RegionsInput
                    value={field.value}
                    onChange={field.onChange}
                    singleSelect={hasArea}
                  />
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          name="area"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Sub-region{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </FormLabel>
              <FormControl>
                <Input placeholder="e.g. Mainland, Downtown, Ikeja" {...field} />
              </FormControl>
              <p className="text-xs text-muted-foreground">
                For more specific pricing within a region. Requires selecting
                exactly one region above.
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        {submitError && <p className="text-sm text-red-600">{submitError}</p>}
        </div>
      </Form>
    </FormModal>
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
    const payload = {
      name: values.name,
      countryCode: values.countryCode ?? null,
      states: values.states,
      area: values.area?.trim() || undefined,
      price: parseFloat(values.price),
      isActive: true,
    };
    if (mode === "create") {
      await create({ storeId: activeStoreId!, ...payload });
      toast.success("Shipping option added");
    } else if (selected) {
      await update({ id: selected.id, ...payload });
      toast.success("Shipping option updated");
    }
  };

  const handleDelete = async (opt: ShippingOption) => {
    try {
      await remove(opt.id);
      toast.success("Option deleted");
    } catch {
      toast.error("Failed to delete");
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
    onDelete: handleDelete,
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
        tableMeta={{
          onEdit: openEdit,
          onDelete: handleDelete,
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

      <OptionFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        mode={mode}
        initialValues={selected}
        onSubmit={handleSubmit}
      />
    </>
  );
}

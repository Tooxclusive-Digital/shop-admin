"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import { MapPin } from "lucide-react";
import { toast } from "sonner";

import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { extractErrorMessage } from "@/shared/utils/error-handler";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { RegionsInput } from "@/shared/ui/country-state-select";
import { EmptyState } from "@/shared/ui/empty-state";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import FormError from "@/shared/ui/form-error";
import { Input } from "@/shared/ui/input";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import {
  OptionField,
  SETTINGS_WIDTH,
  SettingsGroup,
  SwitchRow,
} from "@/shared/ui/settings-group";
import { useShippingPermissions } from "@/features/fulfillment/hooks/use-shipping-permissions";
import { PICKUP_LIST_HREF } from "@/features/fulfillment/shipping-tabs";
import { useGetStoreLocations } from "@/features/inventory/core/hooks/use-inventory";

import {
  useCreatePickupLocation,
  useGetPickupLocations,
  useUpdatePickupLocation,
} from "../hooks/use-pickup-locations";
import {
  PickupLocationSchema,
  type PickupLocationValues,
} from "../schema/pickup-location.schema";

const EMPTY: PickupLocationValues = {
  name: "",
  inventoryLocationId: "",
  isActive: true,
  instructions: null,
  address1: "",
  address2: null,
  state: "",
};

export function PickupLocationFormClient({
  locationId,
}: {
  locationId?: string;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canCreate, canUpdate } = useShippingPermissions(permissions);

  const isEdit = !!locationId;

  const { data: locations = [], isPending } = useGetPickupLocations(
    session,
    axios,
    activeStoreId,
  );
  const existing = isEdit
    ? locations.find((l) => l.id === locationId)
    : undefined;

  const { data: stockLocations } = useGetStoreLocations(
    activeStoreId,
    session,
    axios,
  );
  // Warehouses first, then the main location, then by name.
  const stockOptions = useMemo(
    () =>
      (stockLocations ?? [])
        .filter((l) => l.isActive)
        .sort(
          (a, b) =>
            Number(b.type === "warehouse") - Number(a.type === "warehouse") ||
            Number(b.isPrimary) - Number(a.isPrimary) ||
            (a.name ?? "").localeCompare(b.name ?? ""),
        )
        .map((l) => ({ value: l.locationId, label: l.name })),
    [stockLocations],
  );

  const createLocation = useCreatePickupLocation(session, axios);
  const updateLocation = useUpdatePickupLocation(session, axios);
  const isSubmitting = createLocation.isPending || updateLocation.isPending;
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<PickupLocationValues>({
    resolver: zodResolver(PickupLocationSchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (!existing) return;
    form.reset({
      id: existing.id,
      name: existing.name ?? "",
      inventoryLocationId: existing.inventoryLocationId ?? "",
      isActive: Boolean(existing.isActive),
      instructions: existing.instructions ?? null,
      address1: existing.address1 ?? "",
      address2: existing.address2 ?? null,
      state: existing.state ?? "",
    });
  }, [existing, form]);

  // A new one starts on the first stock location. Only that field, since
  // the list can arrive after the merchant has started typing.
  const firstStockId = stockOptions[0]?.value;
  useEffect(() => {
    if (isEdit || !firstStockId || form.getValues("inventoryLocationId")) {
      return;
    }
    form.setValue("inventoryLocationId", firstStockId);
  }, [firstStockId, form, isEdit]);

  const canSubmit = isEdit ? canUpdate : canCreate && !!activeStoreId;

  const saved = useDone();
  const onSubmit = async (values: PickupLocationValues) => {
    const payload = {
      name: values.name,
      inventoryLocationId: values.inventoryLocationId || null,
      isActive: values.isActive,
      instructions: values.instructions ?? null,
      address1: values.address1,
      address2: values.address2 ?? null,
      state: values.state,
      storeId: activeStoreId,
    };
    try {
      setSubmitError(null);
      if (existing) {
        await updateLocation.mutateAsync({ id: existing.id, input: payload });
      } else {
        await createLocation.mutateAsync(payload);
      }
      saved.leave(() => router.push(PICKUP_LIST_HREF));
    } catch (err) {
      const message = extractErrorMessage(err);
      setSubmitError(message);
      toast.error(message);
    }
  };

  if (isEdit && isPending) return <Loading />;

  // A stale link, or one from another store. A blank form here would
  // create a second location on save.
  if (isEdit && !existing) {
    return (
      <EmptyState
        icon={<MapPin />}
        title="Pickup location not found"
        description="It may have been deleted, or it belongs to a different store."
        primaryAction={{ label: "Back to pickup", href: PICKUP_LIST_HREF }}
      />
    );
  }

  return (
    <div className={SETTINGS_WIDTH}>
      <BackButton href={PICKUP_LIST_HREF} label="Back to pickup" />
      <PageHeader
        title={isEdit ? "Edit pickup location" : "Create pickup location"}
      />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="mt-6 space-y-9 pb-6"
          noValidate
        >
          <SettingsGroup
            title="The location"
            description="The name customers choose at checkout."
          >
            <FormField
              name="name"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Lekki" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="inventoryLocationId"
              control={form.control}
              render={({ field }) => (
                <OptionField
                  label="Stock comes from"
                  required={false}
                  field={field}
                  options={stockOptions}
                />
              )}
            />
          </SettingsGroup>

          <SettingsGroup
            title="Address"
            description="Where customers go to collect their order."
          >
            <FormField
              name="address1"
              control={form.control}
              render={({ field }) => (
                <FormItem className="col-span-full">
                  <FormLabel required>Address</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Shop, street and nearest landmark"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="address2"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address line 2</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Suite, floor or directions"
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(e.target.value || null)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="state"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>State</FormLabel>
                  {/* Free text: pickup locations have no country yet, so
                      there's no list of states to choose from. */}
                  <RegionsInput
                    value={field.value ? [field.value] : []}
                    onChange={(v) => field.onChange(v[0] ?? "")}
                    singleSelect
                    placeholder="e.g. Lagos"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </SettingsGroup>

          <SettingsGroup title="At checkout">
            <FormField
              name="isActive"
              control={form.control}
              render={({ field }) => (
                <div className="col-span-full">
                  <SwitchRow
                    label="Active"
                    description="Off, customers can't choose it at checkout."
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
                  />
                </div>
              )}
            />
          </SettingsGroup>

          <FormError message={submitError ?? undefined} />

          <FormActionBar>
            <Button
              type="submit"
              disabled={!canSubmit || isSubmitting}
              isLoading={isSubmitting}
              busyLabel={isEdit ? "Saving" : "Creating"}
              doneLabel={isEdit ? "Saved" : "Created"}
              isDone={saved.isDone}
            >
              {isEdit ? "Save changes" : "Create pickup location"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(PICKUP_LIST_HREF)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          </FormActionBar>
        </form>
      </Form>
    </div>
  );
}

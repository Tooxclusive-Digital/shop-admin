"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin } from "lucide-react";

import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { EmptyState } from "@/shared/ui/empty-state";
import { Form } from "@/shared/ui/form";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import FormError from "@/shared/ui/form-error";
import { SETTINGS_WIDTH } from "@/shared/ui/settings-group";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { codeify } from "@/shared/utils/codeify";
import { countryCodeFromName } from "@/shared/ui/country-state-select";

import { useInventoryLocations } from "../hooks/use-inventory-locations";
import type { UpdateInventoryLocationPayload } from "../types/inventory-location.type";
import {
  InventoryLocationSchema,
  type InventoryLocationFormValues,
} from "../schema/inventory-locations.schema";
import { InventoryLocationFields } from "./inventory-location-fields";

const EMPTY: InventoryLocationFormValues = {
  name: "",
  code: "",
  type: "warehouse",
  addressLine1: "",
  addressLine2: "",
  city: "",
  region: "",
  postalCode: "",
  country: "",
  countryCode: "",
  isActive: true,
  fulfillsOnlineOrders: true,
};

export function InventoryLocationFormClient({
  locationId,
}: {
  locationId?: string;
}) {
  const router = useRouter();
  const isEdit = !!locationId;
  const { activeStoreId } = useStoreScope();

  const { locations, isPending, createLocation } = useInventoryLocations();
  const existing = useMemo(
    () => (isEdit ? locations.find((l) => l.id === locationId) : undefined),
    [locations, locationId, isEdit],
  );

  const [submitError, setSubmitError] = useState<string | null>(null);


  const form = useForm<InventoryLocationFormValues>({
    resolver: zodResolver(InventoryLocationSchema),
    defaultValues: EMPTY,
    mode: "onChange",
  });

  const nameValue = useWatch({ control: form.control, name: "name" });
  const typeValue = useWatch({ control: form.control, name: "type" });

  // Auto-generate the code from the name, on create only — an existing
  // location's code may already be referenced elsewhere.
  useEffect(() => {
    if (isEdit) return;
    const newCode = codeify(nameValue || "");
    if (form.getValues("code") !== newCode) {
      form.setValue("code", newCode, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }, [nameValue, isEdit, form]);

  // A new warehouse ships online orders and a new shop doesn't, as on the
  // backend: picking the type sets the box, which the merchant can change.
  useEffect(() => {
    if (isEdit) return;
    form.setValue("fulfillsOnlineOrders", typeValue === "warehouse");
  }, [typeValue, isEdit, form]);

  useEffect(() => {
    if (!isEdit || !existing) return;
    const country = existing.country ?? "";
    form.reset({
      name: existing.name,
      code: existing.code ?? "",
      type: existing.type,
      addressLine1: existing.addressLine1 ?? "",
      addressLine2: existing.addressLine2 ?? "",
      city: existing.city ?? "",
      region: existing.region ?? "",
      postalCode: existing.postalCode ?? "",
      country,
      // Best-effort: only resolves if the stored name matches a real country
      // name exactly (true for anything saved after this was introduced).
      countryCode: countryCodeFromName(country) ?? "",
      isActive: existing.isActive,
      fulfillsOnlineOrders:
        existing.fulfillsOnlineOrders ?? existing.type === "warehouse",
    });
  }, [existing, isEdit, form]);

  const saved = useDone();
  const updateLocation = useUpdateMutation<UpdateInventoryLocationPayload>({
    endpoint: `/api/inventory/locations/${locationId}`,
    successMessage: null,
    refetchKey: "inventory-locations",
    method: "PATCH",
  });

  const backToList = () => router.push("/settings/locations");

  const onSubmit = async (values: InventoryLocationFormValues) => {
    setSubmitError(null);

    // countryCode only exists to drive the country/state pickers — country
    // already holds the readable name, so it's the one submitted.
    const payload = {
      name: values.name,
      code: values.code || undefined,
      type: values.type,
      addressLine1: values.addressLine1 || undefined,
      addressLine2: values.addressLine2 || undefined,
      city: values.city || undefined,
      region: values.region || undefined,
      postalCode: values.postalCode || undefined,
      country: values.country || undefined,
      isActive: values.isActive,
      fulfillsOnlineOrders: values.fulfillsOnlineOrders,
    };

    if (isEdit) {
      await updateLocation(payload, setSubmitError, () =>
        saved.leave(backToList),
      );
      return;
    }

    await createLocation(
      { ...payload, storeId: activeStoreId },
      setSubmitError,
      undefined,
      () => saved.leave(backToList),
    );
  };

  // `isPending`, not `isLoading`: the locations query waits for
  // activeStoreId, and `isLoading` is false for a query that hasn't
  // started, so a fresh page load would look like a missing location.
  if (isEdit && isPending) return <Loading />;

  // A stale link, or a location that belongs to another store.
  if (isEdit && !existing) {
    return (
      <EmptyState
        icon={<MapPin />}
        title="Location not found"
        description="It may have been deleted, or it belongs to a different store."
        primaryAction={{
          label: "Back to locations",
          href: "/settings/locations",
        }}
      />
    );
  }

  return (
    <div className={SETTINGS_WIDTH}>
      <BackButton href="/settings/locations" label="Back to locations" />
      <PageHeader title={isEdit ? "Edit location" : "New location"} />

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="mt-6 space-y-9 pb-6"
        >
          <InventoryLocationFields form={form} />

          <FormError message={submitError ?? undefined} />

          <FormActionBar>
            <Button
              type="submit"
              isLoading={form.formState.isSubmitting}
              busyLabel={isEdit ? "Saving" : "Creating"}
              doneLabel={isEdit ? "Saved" : "Created"}
              isDone={saved.isDone}
            >
              {isEdit ? "Save changes" : "Create location"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={backToList}
              disabled={form.formState.isSubmitting}
            >
              Cancel
            </Button>
          </FormActionBar>
        </form>
      </Form>
    </div>
  );
}

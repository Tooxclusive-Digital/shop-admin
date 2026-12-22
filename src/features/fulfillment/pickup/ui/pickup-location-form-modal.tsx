/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import FormError from "@/shared/ui/form-error";
import { OptionField, SwitchRow } from "@/shared/ui/settings-group";
import type { PickupLocation } from "../types/pickup-location.type";
import {
  PickupLocationSchema,
  type PickupLocationValues,
} from "../schema/pickup-location.schema";
import { useGetStoreLocations } from "@/features/inventory/core/hooks/use-inventory";
import { RegionsInput } from "@/shared/ui/country-state-select";

type Mode = "create" | "edit";

export function PickupLocationFormModal({
  open,
  onClose,
  mode,
  initialValues,
  onSubmit,
  isSubmitting,
}: {
  open: boolean;
  onClose: () => void;
  mode: Mode;
  initialValues?: PickupLocation | null;
  onSubmit: (values: PickupLocationValues) => Promise<void>;
  isSubmitting?: boolean;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const { data: locations = [] } = useGetStoreLocations(
    activeStoreId,
    session,
    axios,
  );

  // reuse your sorting preference: warehouse → primary → name
  const locationOptions = useMemo(() => {
    const active = locations.filter((l: any) => l.isActive);
    return [...active].sort((a: any, b: any) => {
      const aWarehouse = a.type === "warehouse" ? 0 : 1;
      const bWarehouse = b.type === "warehouse" ? 0 : 1;
      if (aWarehouse !== bWarehouse) return aWarehouse - bWarehouse;

      const aPrimary = a.isPrimary ? 0 : 1;
      const bPrimary = b.isPrimary ? 0 : 1;
      if (aPrimary !== bPrimary) return aPrimary - bPrimary;

      return (a.name ?? "").localeCompare(b.name ?? "");
    });
  }, [locations]);

  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<PickupLocationValues>({
    resolver: zodResolver(PickupLocationSchema),
    defaultValues: {
      isActive: true,
      instructions: null,
      name: "",
      inventoryLocationId: "",
      address1: "",
      address2: null,
      state: "",
    },
  });

  useEffect(() => {
    if (!open) return;

    if (mode === "edit" && initialValues) {
      form.reset(
        {
          id: initialValues.id,
          name: initialValues.name ?? "",
          inventoryLocationId: initialValues.inventoryLocationId ?? "",
          isActive: Boolean(initialValues.isActive),
          instructions: initialValues.instructions ?? null,
          address1: initialValues.address1 ?? "",
          address2: initialValues.address2 ?? null,
          state: initialValues.state ?? "",
        },
        { keepErrors: false },
      );
    } else {
      // set a sensible default inventory origin (warehouse/primary) if available
      const defaultLocId = locationOptions[0]?.locationId ?? "";

      form.reset(
        {
          name: "",
          inventoryLocationId: defaultLocId,
          isActive: true,
          instructions: null,
          address1: "",
          address2: null,
          state: "",
        },
        { keepErrors: false },
      );
    }
  }, [open, mode, initialValues, form, locationOptions]);

  const handleSubmit = async (values: PickupLocationValues) => {
    try {
      await onSubmit(values);
      form.reset();
      setSubmitError(null);
      onClose();
    } catch (err: any) {
      setSubmitError(err?.message ?? "Failed to save pickup location");
    }
  };

  return (
    <FormModal
      open={open}
      title={
        mode === "edit" ? "Edit pickup location" : "Create pickup location"
      }
      submitLabel={mode === "edit" ? "Save changes" : "Create"}
      onClose={onClose}
      onSubmit={form.handleSubmit(handleSubmit)}
      isSubmitting={isSubmitting}
    >
      <Form {...form}>
        <div className="grid items-start gap-5 sm:grid-cols-2">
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
                options={locationOptions.map((l: any) => ({
                  value: l.locationId,
                  label: l.name,
                }))}
              />
            )}
          />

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
                    onChange={(e) =>
                      field.onChange(e.target.value ? e.target.value : null)
                    }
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
                {/* Pickup locations have no country field yet (backend
                    column doesn't exist) — free-text input instead of
                    a hardcoded Nigeria-only dropdown, until a country
                    field lands and this can become a real
                    StatesSelector like the other location forms. */}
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

          <FormField
            name="isActive"
            control={form.control}
            render={({ field }) => (
              <div className="col-span-full border-t pt-5">
                <SwitchRow
                  label="Active"
                  description="Off, customers can't choose it at checkout."
                  checked={!!field.value}
                  onCheckedChange={field.onChange}
                />
              </div>
            )}
          />

          <div className="col-span-full empty:hidden">
            <FormError message={submitError ?? undefined} />
          </div>
        </div>
      </Form>
    </FormModal>
  );
}

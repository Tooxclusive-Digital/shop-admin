"use client";

import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useStores } from "@/features/settings/stores/core/hooks/use-stores";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormControl,
  FormDescription,
} from "@/shared/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { FormSheet } from "@/shared/ui/form-sheet";
import { ManualOrderFormModalProps } from "../types/manual-order.type";
import {
  ManualOrderFormValues,
  ManualOrderSchema,
} from "../schema/manual-orders.schema";
import { useGetStoreLocations } from "@/features/inventory/core/hooks/use-inventory";
import { Checkbox } from "@/shared/ui/checkbox";
import { cn } from "@/lib/utils";
import { MANUAL_ORDER_CHANNEL_OPTIONS as CHANNEL_OPTIONS } from "../config/channel-options";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
import { useAdminCustomerDetail } from "@/features/customers/hooks/use-admin-customers";
import type { CustomerAddress } from "@/features/customers/types/admin-customer.type";

function toOrderAddress(addr: CustomerAddress) {
  return {
    firstName: addr.firstName,
    lastName: addr.lastName,
    line1: addr.line1,
    line2: addr.line2,
    city: addr.city,
    state: addr.state,
    postalCode: addr.postalCode,
    country: addr.country,
    phone: addr.phone,
  };
}

export function ManualOrderFormSheet({
  open,
  mode,
  order,
  onClose,
  onSubmit,
}: ManualOrderFormModalProps) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const { data: subscription } = useGetMySubscription(session, axios);
  const isCustomPlan = isEnterprisePlan(subscription?.plan.name);

  const { data: locations = [], isLoading: locationsLoading } =
    useGetStoreLocations(activeStoreId, session, axios);

  // Manual orders previously always defaulted to NGN regardless of the
  // store's own configured currency — for a non-Nigerian store this
  // silently wrote the wrong currency onto every order a merchant didn't
  // think to correct in the dropdown below.
  const { stores } = useStores();
  const activeStore = stores.find((s) => s.id === activeStoreId);
  const storeDefaultCurrency = activeStore?.defaultCurrency ?? "NGN";

  const form = useForm<ManualOrderFormValues>({
    resolver: zodResolver(ManualOrderSchema),
    defaultValues: {
      currency: storeDefaultCurrency,
      channel: "manual",
      originInventoryLocationId: "",
      fulfillmentModel: "stock_first",
      customerId: null,
      shippingAddress: null,
      billingAddress: null,
      skipDraft: false,
    },
    mode: "onChange",
  });

  const defaultOriginId = useMemo(() => {
    const first = locations?.[0];
    return first?.locationId ?? "";
  }, [locations]);

  // Auto-fill shipping/billing from the selected customer's saved
  // addresses — previously this modal had no customer field rendered at
  // all despite customerId being in the schema, so address always
  // submitted null even when creating an order for a real customer.
  const selectedCustomerId = useWatch({
    control: form.control,
    name: "customerId",
  });
  const { data: customerDetail } = useAdminCustomerDetail(
    selectedCustomerId || null,
    session,
    axios,
  );

  useEffect(() => {
    if (!selectedCustomerId) {
      form.setValue("shippingAddress", null);
      form.setValue("billingAddress", null);
      return;
    }
    if (!customerDetail?.addresses?.length) return;

    const addresses = customerDetail.addresses;
    const shipping =
      addresses.find((a) => a.isDefaultShipping) ?? addresses[0];
    const billing = addresses.find((a) => a.isDefaultBilling) ?? shipping;

    if (shipping) form.setValue("shippingAddress", toOrderAddress(shipping));
    if (billing) form.setValue("billingAddress", toOrderAddress(billing));
  }, [customerDetail, selectedCustomerId, form]);

  useEffect(() => {
    if (mode !== "create") return;
    if (open && !order) {
      form.reset({
        currency: storeDefaultCurrency,
        channel: "manual",
        originInventoryLocationId: "",
        fulfillmentModel: isCustomPlan ? "payment_first" : "stock_first",
        customerId: null,
        shippingAddress: null,
        billingAddress: null,
        skipDraft: false,
      });
    }
  }, [open, mode, order, form, isCustomPlan, storeDefaultCurrency]);

  useEffect(() => {
    if (!open) return;
    const current = form.getValues("originInventoryLocationId");
    if (!current && defaultOriginId) {
      form.setValue("originInventoryLocationId", defaultOriginId, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }, [defaultOriginId, open, form]);

  const handleSubmit = async (values: ManualOrderFormValues) => {
    await onSubmit({
      ...values,
      storeId: activeStoreId ?? null,
    });
  };

  return (
    <FormSheet
      open={open}
      mode={mode}
      title="Create Manual Order"
      onClose={onClose}
      onSubmit={form.handleSubmit(handleSubmit)}
      isSubmitting={form.formState.isSubmitting}
      submitLabel="Create Order"
    >
      <Form {...form}>
        <div className="space-y-4">
          {/* Customer (optional) */}
          <FormField
            control={form.control}
            name="customerId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Customer (optional)</FormLabel>
                <FormControl>
                  <AdminCustomerCombobox
                    storeId={activeStoreId}
                    value={field.value ?? ""}
                    onChange={(id) => field.onChange(id || null)}
                    placeholder="Select a customer (optional)"
                    disabled={!activeStoreId}
                  />
                </FormControl>
                {field.value && customerDetail?.addresses?.length ? (
                  <p className="text-xs text-muted-foreground">
                    Shipping and billing address filled from this
                    customer&apos;s saved address.
                  </p>
                ) : null}
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Channel — icon grid */}
          <FormField
            control={form.control}
            name="channel"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="mb-2">Sales Channel</FormLabel>
                <div className="grid grid-cols-4 gap-3">
                  {CHANNEL_OPTIONS.map((opt) => {
                    const selected = (field.value ?? "manual") === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => field.onChange(opt.value)}
                        className={cn(
                          "flex flex-col items-center gap-2 rounded-lg p-4 text-center font-bold transition-colors cursor-pointer",
                          selected
                            ? "border border-primary bg-primary/10"
                            : "shadow-sm border border-secondary hover:bg-muted/50",
                        )}
                      >
                        {opt.type === "icon" ? (
                          <opt.Icon size={22} color={opt.color} />
                        ) : (
                          <img
                            src={opt.src}
                            alt={opt.label}
                            className="w-6 h-6 object-contain"
                          />
                        )}
                        <span
                          className={cn(
                            "text-xs font-semibold leading-tight",
                            selected ? "text-primary" : "text-muted-foreground",
                          )}
                        >
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Fulfillment Model — Custom plan only */}
          {isCustomPlan && (
            <FormField
              control={form.control}
              name="fulfillmentModel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Fulfillment Model</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select fulfillment model" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="payment_first">
                        Payment First
                      </SelectItem>
                      <SelectItem value="stock_first">Stock First</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {field.value === "payment_first"
                      ? "Client pays first, then you procure and fulfil. Stock is checked at fulfillment."
                      : "Stock must be available before submitting for payment."}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {/* Origin Inventory Location + Currency */}
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="originInventoryLocationId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Origin Inventory Location</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value ?? ""}
                    disabled={!activeStoreId || locationsLoading}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            locationsLoading
                              ? "Loading locations..."
                              : "Select a location"
                          }
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {locations.map(
                        (loc: { locationId: string; name: string }) => (
                          <SelectItem
                            key={loc.locationId}
                            value={loc.locationId}
                          >
                            {loc.name}
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                  {!locationsLoading &&
                    activeStoreId &&
                    locations.length === 0 && (
                      <p className="text-xs text-destructive">
                        No locations found for this store.
                      </p>
                    )}
                </FormItem>
              )}
            />

            {/* Always the store's own currency — not a merchant choice
                here, so there's no dropdown/options list to keep in sync
                with real currencies (it previously only offered
                NGN/USD/EUR and had no way to represent e.g. GBP). */}
            <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Currency</FormLabel>
                  <Select value={field.value} disabled>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={field.value}>
                        {field.value}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Skip Draft */}
          <FormField
            control={form.control}
            name="skipDraft"
            render={({ field }) => (
              <FormItem className="flex items-start gap-3 p-3 border rounded-lg">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-0.5">
                  <FormLabel>Ready to invoice</FormLabel>
                  <FormDescription>
                    Skip draft and immediately create an invoice for this order.
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />
        </div>
      </Form>
    </FormSheet>
  );
}

"use client";

import { AppImage } from "@/shared/ui/app-image";
import { useEffect, useRef } from "react";
import { useWatch } from "react-hook-form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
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
import { useStores } from "@/features/settings/stores/core/hooks/use-stores";
import { useGetStoreLocations } from "@/features/inventory/core/hooks/use-inventory";
import { usePersonLocations } from "@/features/location-access/use-person-locations";
import {
  ConvertQuoteFormValues,
  ConvertQuoteSchema,
} from "../schema/convert-quote.schema";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
import { cn } from "@/lib/utils";
import { MANUAL_ORDER_CHANNEL_OPTIONS as CHANNEL_OPTIONS } from "../../orders/config/channel-options";
import { useAdminCustomerDetail } from "@/features/customers/hooks/use-admin-customers";
import { customerOrderAddresses } from "@/features/orders/lib/order-address";

export type ConvertQuoteToOrderModalProps = {
  open: boolean;
  quoteId: string;
  /** The quote's own linked customer, if any — seeds the combobox so
   * conversion keeps the same customer link by default rather than
   * silently dropping it (this field previously always submitted null). */
  defaultCustomerId?: string | null;
  onClose: () => void;
  onSubmit: (values: ConvertQuoteFormValues) => Promise<void>;
};

export function ConvertQuoteToOrderModal({
  open,
  quoteId,
  defaultCustomerId = null,
  onClose,
  onSubmit,
}: ConvertQuoteToOrderModalProps) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  // Choosing how an order is fulfilled is an Enterprise feature, as on a
  // new manual order: everyone else's quote orders are stock first.
  const { data: subscription } = useGetMySubscription(session, axios);
  const isEnterprise = isEnterprisePlan(subscription?.plan.name);

  const { data: locations = [], isLoading: locationsLoading } =
    useGetStoreLocations(activeStoreId, session, axios);
  // Orders go out from the person's own locations, starting where they're
  // working (docs/location-access/plan.md).
  const { mine: originLocations, preferredId: preferredOriginId } =
    usePersonLocations(
      locations,
      (l: { locationId: string }) => l.locationId,
      { selling: true },
    );

  // Quote-derived orders previously always defaulted to NGN regardless of
  // the store's own configured currency — see manual-order-form-modal.tsx
  // for the same fix.
  const { stores } = useStores();
  const activeStore = stores.find((s) => s.id === activeStoreId);
  const storeDefaultCurrency = activeStore?.defaultCurrency ?? "NGN";

  const form = useForm<ConvertQuoteFormValues>({
    resolver: zodResolver(ConvertQuoteSchema),
    defaultValues: {
      currency: storeDefaultCurrency,
      channel: "manual",
      originInventoryLocationId: "",
      fulfillmentModel: "stock_first",
      customerId: defaultCustomerId,
      shippingAddress: null,
      billingAddress: null,
    },
    mode: "onChange",
  });

  const defaultOriginId = preferredOriginId ?? "";

  // The selected customer's saved addresses go on the order. They are read
  // at submit: filled into the form in an effect, they were wiped by the
  // reset below when the sheet opened with the quote's own customer, so the
  // order had a customer but no address.
  const selectedCustomerId = useWatch({
    control: form.control,
    name: "customerId",
  });
  const { data: customerDetail } = useAdminCustomerDetail(
    selectedCustomerId || null,
    session,
    axios,
  );

  // Only reset on a genuine closed->open transition, not on every
  // re-render while already open.
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      form.reset({
        currency: storeDefaultCurrency,
        channel: "manual",
        originInventoryLocationId: "",
        fulfillmentModel: isEnterprise ? "payment_first" : "stock_first",
        customerId: defaultCustomerId,
        shippingAddress: null,
        billingAddress: null,
      });
    }
    wasOpenRef.current = open;
  }, [
    open,
    form,
    quoteId,
    defaultCustomerId,
    storeDefaultCurrency,
    isEnterprise,
  ]);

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

  const handleSubmit = async (values: ConvertQuoteFormValues) => {
    const customer =
      values.customerId && customerDetail?.id === values.customerId
        ? customerDetail
        : null;
    await onSubmit({ ...values, ...customerOrderAddresses(customer) });
  };

  return (
    <FormSheet
      open={open}
      mode="create"
      title="Create Order from Quote"
      onClose={onClose}
      onSubmit={form.handleSubmit(handleSubmit)}
      isSubmitting={form.formState.isSubmitting}
      submitLabel="Create Order"
      description="Creates a draft manual/POS order and adds all quote items."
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
                    allowAddNew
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

          {/* Channel — icon grid, matching manual order creation */}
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
                          <AppImage
                            width={24}
                            height={24}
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

          {/* Fulfillment Model — Enterprise only */}
          {isEnterprise && (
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
                    disabled={
                      !activeStoreId ||
                      locationsLoading ||
                      originLocations.length <= 1
                    }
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
                      {originLocations.map(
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
                  {!locationsLoading &&
                    locations.length > 0 &&
                    originLocations.length === 0 && (
                      <p className="text-xs text-destructive">
                        You don&apos;t work at a location in this store.
                      </p>
                    )}
                </FormItem>
              )}
            />

            {/* Always the store's own currency — not a merchant choice
                here, matching manual-order-form-modal.tsx. */}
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
                      <SelectItem value={field.value}>{field.value}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>
      </Form>
    </FormSheet>
  );
}

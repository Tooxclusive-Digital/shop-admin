"use client";

import { useEffect, useMemo, useRef } from "react";
import { useWatch } from "react-hook-form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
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
import {
  ConvertQuoteFormValues,
  ConvertQuoteSchema,
} from "../schema/convert-quote.schema";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
import { Checkbox } from "@/shared/ui/checkbox";
import { cn } from "@/lib/utils";
import { MANUAL_ORDER_CHANNEL_OPTIONS as CHANNEL_OPTIONS } from "../../orders/config/channel-options";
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

  const { data: locations = [], isLoading: locationsLoading } =
    useGetStoreLocations(activeStoreId, session, axios);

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
      fulfillmentModel: "payment_first", // default for quote-derived orders
      customerId: defaultCustomerId,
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
  // addresses — previously this modal always submitted null for both,
  // even when a real customer with real addresses was picked.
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

  // Only reset on a genuine closed->open transition, not on every
  // re-render while already open — this used to run whenever
  // defaultCustomerId/form's dependency identity changed for any reason,
  // and since it unconditionally nulls both addresses, it could wipe out
  // whatever the address-autofill effect above had just set.
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      form.reset({
        currency: storeDefaultCurrency,
        channel: "manual",
        originInventoryLocationId: "",
        fulfillmentModel: "payment_first",
        customerId: defaultCustomerId,
        shippingAddress: null,
        billingAddress: null,
        skipDraft: false,
      });
    }
    wasOpenRef.current = open;
  }, [open, form, quoteId, defaultCustomerId, storeDefaultCurrency]);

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
    await onSubmit(values);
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

          {/* Fulfillment Model */}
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
                    <SelectItem value="payment_first">Payment First</SelectItem>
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
              <FormItem className="flex items-start gap-3 rounded-lg border p-3">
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

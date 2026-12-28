"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { AppImage } from "@/shared/ui/app-image";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import PageHeader from "@/shared/ui/page-header";
import { FormActionBar } from "@/shared/ui/form-action-bar";
import { Separator } from "@/shared/ui/separator";
import { H3 } from "@/shared/ui/typography";
import { Label } from "@/shared/ui/label";
import Loading from "@/shared/ui/loading";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
import {
  CustomItemModal,
  type CustomItemValue,
} from "@/shared/ui/custom-item-modal";
import {
  VariantPickerSheet,
  type PickedItem,
} from "@/shared/ui/variant-picker-sheet";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useStores } from "@/features/settings/stores/core/hooks/use-stores";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";
import { useGetStoreLocations } from "@/features/inventory/core/hooks/use-inventory";
import { usePersonLocations } from "@/features/location-access/use-person-locations";
import { useAdminCustomerDetail } from "@/features/customers/hooks/use-admin-customers";
import { customerOrderAddresses } from "../lib/order-address";
import { NewOrderItemRow } from "./new-order-item-row";
import { MANUAL_ORDER_CHANNEL_OPTIONS as CHANNEL_OPTIONS } from "../config/channel-options";
import type { ManualOrderFormValues } from "../schema/manual-orders.schema";

const ORDERS_HREF = "/sales/orders";

type ProductLine = {
  variantId: string;
  productName: string | null;
  title: string | null;
  sku: string | null;
  imageUrl: string | null;
  /** Stock at the fulfilment location when picked; dropped if it changes. */
  available?: number;
  quantity: number;
  /** As typed; the variant's price to start with. */
  price: string;
  /** The variant's own price, so an untouched line lets the backend price it. */
  listPrice: string;
};

type CustomLine = CustomItemValue & { key: string };

const variantLabel = (title?: string | null) =>
  title && title !== "Default Title" ? title : null;

/**
 * Its own page rather than a sheet, laid out like the order page it
 * creates: items and totals on the left, the customer and order details
 * on the right, with the items picked before saving. The order and its
 * items are created in one call (POST /orders/manual with items), so a
 * product that can't be reserved stops the whole thing.
 */
export function NewManualOrderPage() {
  const router = useRouter();
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();

  const { data: subscription } = useGetMySubscription(session, axios);
  const isCustomPlan = isEnterprisePlan(subscription?.plan.name);

  const { stores } = useStores();
  const currency =
    stores.find((s) => s.id === activeStoreId)?.defaultCurrency ?? "NGN";

  const { data: locations = [], isLoading: locationsLoading } =
    useGetStoreLocations(activeStoreId, session, axios);
  // Orders go out from the person's own locations, starting where they're
  // working (docs/location-access/plan.md).
  const { mine: originLocations, preferredId } = usePersonLocations(
    locations,
    (l: { locationId: string }) => l.locationId,
    { selling: true },
  );

  // "Create order" on a customer's page starts with them chosen.
  const searchParams = useSearchParams();
  const [customerId, setCustomerId] = useState<string | null>(() =>
    searchParams.get("customer"),
  );
  const [channel, setChannel] =
    useState<NonNullable<ManualOrderFormValues["channel"]>>("manual");
  const [fulfillmentModel, setFulfillmentModel] = useState<
    "payment_first" | "stock_first" | null
  >(null);
  const [locationId, setLocationId] = useState("");
  const [lines, setLines] = useState<ProductLine[]>([]);
  const [customLines, setCustomLines] = useState<CustomLine[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  // A fresh dialog each time it opens (it keeps what was typed otherwise).
  const [customKey, setCustomKey] = useState(0);
  const saved = useDone();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Enterprise starts on Payment First, as the sheet did; everyone else is
  // always Stock First.
  const model = isCustomPlan
    ? (fulfillmentModel ?? "payment_first")
    : "stock_first";
  const origin =
    originLocations.find(
      (l: { locationId: string }) => l.locationId === locationId,
    ) ??
    originLocations.find(
      (l: { locationId: string }) => l.locationId === preferredId,
    ) ??
    originLocations[0];

  const { data: customer } = useAdminCustomerDetail(customerId, session, axios);

  // Any change to the items clears the last error: it was about them.
  const updateLines: typeof setLines = (next) => {
    setSubmitError(null);
    setLines(next);
  };
  const updateCustomLines: typeof setCustomLines = (next) => {
    setSubmitError(null);
    setCustomLines(next);
  };

  const subtotal = useMemo(
    () =>
      lines.reduce((s, l) => s + (Number(l.price) || 0) * l.quantity, 0) +
      customLines.reduce((s, l) => s + l.unitPrice * l.quantity, 0),
    [lines, customLines],
  );
  const itemCount = lines.length + customLines.length;

  const setLine = (variantId: string, patch: Partial<ProductLine>) =>
    updateLines((prev) =>
      prev.map((l) => (l.variantId === variantId ? { ...l, ...patch } : l)),
    );

  const handlePick = (picked: PickedItem[]) => {
    updateLines((prev) => {
      const next = [...prev];
      for (const p of picked) {
        const i = next.findIndex((l) => l.variantId === p.variantId);
        if (i >= 0) {
          next[i] = { ...next[i], quantity: next[i].quantity + p.quantity };
          continue;
        }
        const price = p.unitPrice != null ? String(p.unitPrice) : "";
        next.push({
          variantId: p.variantId,
          productName: p.productName ?? null,
          title: p.title ?? null,
          sku: p.sku ?? null,
          imageUrl: p.imageUrl ?? null,
          available: p.available,
          quantity: p.quantity,
          price,
          listPrice: price,
        });
      }
      return next;
    });
    setPickerOpen(false);
  };

  const changeLocation = (id: string) => {
    setLocationId(id);
    // Stock was read at the old location.
    updateLines((prev) => prev.map((l) => ({ ...l, available: undefined })));
  };

  const addCustom = (value: CustomItemValue) => {
    updateCustomLines((prev) => [
      ...prev,
      { ...value, key: crypto.randomUUID() },
    ]);
    setCustomOpen(false);
  };

  const openCustom = () => {
    setCustomKey((k) => k + 1);
    setCustomOpen(true);
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeStoreId || !origin) {
      setSubmitError("Choose where the order is fulfilled from.");
      return;
    }
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const res = await axios.post("/api/orders/manual", {
        storeId: activeStoreId,
        currency,
        channel,
        fulfillmentModel: model,
        originInventoryLocationId: origin.locationId,
        customerId,
        ...customerOrderAddresses(customerId ? customer : null),
        items: lines.map((l) => ({
          variantId: l.variantId,
          quantity: l.quantity,
          // A changed price is sent; an untouched one is the backend's own.
          ...(l.price !== l.listPrice && l.price !== ""
            ? { unitPrice: Number(l.price) }
            : {}),
        })),
        customItems: customLines.map(({ name, quantity, unitPrice }) => ({
          name,
          quantity,
          unitPrice,
        })),
      });
      const created = res.data?.data ?? res.data;
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      saved.leave(() => router.push(`/sales/orders/${created.id}`));
    } catch (err: unknown) {
      const data = (
        err as {
          response?: {
            data?: { error?: { message?: unknown }; message?: unknown };
          };
        }
      )?.response?.data;
      const msg =
        data?.error?.message ?? data?.message ?? "Something went wrong.";
      setSubmitError(Array.isArray(msg) ? msg.join(" | ") : String(msg));
      setIsSubmitting(false);
    }
  };

  if (locationsLoading) return <Loading />;

  const locationName = origin?.name ?? "this location";
  const customerName =
    customer &&
    (customer.displayName ||
      [customer.firstName, customer.lastName].filter(Boolean).join(" ") ||
      customer.companyName);
  const channelIcon = (opt: (typeof CHANNEL_OPTIONS)[number]) =>
    opt.type === "icon" ? (
      <opt.Icon size={15} color={opt.color} />
    ) : (
      <AppImage
        width={15}
        height={15}
        src={opt.src}
        alt=""
        className="h-[15px] w-[15px] object-contain"
      />
    );

  return (
    <section className="space-y-6">
      <BackButton href={ORDERS_HREF} label="Back to orders" />
      <PageHeader title="New order" />

      {/* Laid out like the order page it creates: items and totals on the
          left, who it's for and how it goes out on the right. */}
      <form onSubmit={onSubmit}>
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="min-w-0 space-y-6">
            <section
              data-tour="new-order-items"
              className="rounded-lg border bg-card"
            >
              <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
                <h3 className="text-sm font-semibold sm:text-base">
                  Items{" "}
                  <span className="text-muted-foreground">({itemCount})</span>
                </h3>
                {itemCount > 0 && (
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="clean"
                      size="sm"
                      onClick={openCustom}
                    >
                      Add custom item
                    </Button>
                    <Button
                      type="button"
                      variant="clean"
                      size="sm"
                      onClick={() => setPickerOpen(true)}
                      disabled={!origin}
                    >
                      Add products
                    </Button>
                  </div>
                )}
              </div>

              {itemCount === 0 ? (
                <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
                  <p className="text-sm text-muted-foreground">
                    Add what the customer is buying. Stock shown is at{" "}
                    {locationName}.
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setPickerOpen(true)}
                      disabled={!origin}
                    >
                      Add products
                    </Button>
                    <Button
                      type="button"
                      variant="clean"
                      size="sm"
                      onClick={openCustom}
                    >
                      Add custom item
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="divide-y">
                  {lines.map((l) => (
                    <NewOrderItemRow
                      key={l.variantId}
                      name={l.productName ?? l.title ?? "Product"}
                      detail={[
                        variantLabel(l.title),
                        l.sku ? `SKU ${l.sku}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                      imageUrl={l.imageUrl}
                      quantity={l.quantity}
                      onQuantityChange={(quantity) =>
                        setLine(l.variantId, { quantity })
                      }
                      price={l.price}
                      onPriceChange={(price) => setLine(l.variantId, { price })}
                      currency={currency}
                      warning={
                        model === "stock_first" &&
                        l.available != null &&
                        l.quantity > l.available
                          ? `Only ${l.available} at ${locationName}`
                          : null
                      }
                      onRemove={() =>
                        updateLines((prev) =>
                          prev.filter((x) => x.variantId !== l.variantId),
                        )
                      }
                    />
                  ))}
                  {customLines.map((c) => (
                    <NewOrderItemRow
                      key={c.key}
                      name={c.name}
                      isCustom
                      quantity={c.quantity}
                      onQuantityChange={(quantity) =>
                        updateCustomLines((prev) =>
                          prev.map((x) =>
                            x.key === c.key ? { ...x, quantity } : x,
                          ),
                        )
                      }
                      price={String(c.unitPrice)}
                      onPriceChange={(price) =>
                        updateCustomLines((prev) =>
                          prev.map((x) =>
                            x.key === c.key
                              ? { ...x, unitPrice: Number(price) || 0 }
                              : x,
                          ),
                        )
                      }
                      currency={currency}
                      onRemove={() =>
                        updateCustomLines((prev) =>
                          prev.filter((x) => x.key !== c.key),
                        )
                      }
                    />
                  ))}
                </div>
              )}
            </section>

            {submitError && (
              <div className="space-y-1 rounded-md border border-red-200 bg-red-50 p-3">
                {submitError.split(" | ").map((line, i) => (
                  <p key={i} className="text-xs text-red-600">
                    {line.trim()}
                  </p>
                ))}
              </div>
            )}

            <section className="space-y-3 rounded-lg border bg-card p-4">
              <H3 className="text-base">Summary</H3>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  Subtotal · {itemCount} item{itemCount !== 1 ? "s" : ""}
                </span>
                <span className="tabular-nums">
                  {money(subtotal, currency)}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-sm font-semibold">
                <span>Total</span>
                <span className="tabular-nums">
                  {money(subtotal, currency)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Discount, shipping and tax are added on the order once it&apos;s
                created.
              </p>
            </section>
          </div>

          <div className="space-y-6">
            <section
              data-tour="new-order-customer"
              className="space-y-3 rounded-lg border p-4"
            >
              <H3 className="text-base">Customer</H3>
              <AdminCustomerCombobox
                allowAddNew
                storeId={activeStoreId}
                value={customerId ?? ""}
                onChange={(id) => setCustomerId(id || null)}
                selectedLabel={customerName || undefined}
                placeholder="Find or add a customer"
                disabled={!activeStoreId}
              />
              {customerId && customer && (
                <div className="space-y-1 text-sm">
                  {customerName && (
                    <div className="font-medium">{customerName}</div>
                  )}
                  {customer.email && (
                    <div className="text-muted-foreground">
                      {customer.email}
                    </div>
                  )}
                  {customer.phone && (
                    <div className="text-muted-foreground">
                      {customer.phone}
                    </div>
                  )}
                  <p className="pt-1 text-xs text-muted-foreground">
                    {customer.addresses?.length
                      ? "Their saved address goes on the order."
                      : "No saved address."}
                  </p>
                </div>
              )}
            </section>

            <section
              data-tour="new-order-details"
              className="space-y-4 rounded-lg border p-4"
            >
              <H3 className="text-base">Order details</H3>

              <div className="space-y-1.5">
                <Label>Sales channel</Label>
                <Select
                  value={channel}
                  onValueChange={(v) => setChannel(v as typeof channel)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CHANNEL_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        <span className="flex items-center gap-2">
                          {channelIcon(opt)}
                          {opt.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Fulfilment location</Label>
                <Select
                  value={origin?.locationId ?? ""}
                  onValueChange={changeLocation}
                  disabled={originLocations.length <= 1}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a location" />
                  </SelectTrigger>
                  <SelectContent>
                    {originLocations.map(
                      (l: { locationId: string; name: string }) => (
                        <SelectItem key={l.locationId} value={l.locationId}>
                          {l.name}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
                {locations.length > 0 && originLocations.length === 0 && (
                  <p className="text-xs text-destructive">
                    You don&apos;t work at a location in this store.
                  </p>
                )}
              </div>

              {isCustomPlan && (
                <div className="space-y-1.5">
                  <Label>Order type</Label>
                  <Select
                    value={model}
                    onValueChange={(v) =>
                      setFulfillmentModel(v as "payment_first" | "stock_first")
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="payment_first">
                        Payment First
                      </SelectItem>
                      <SelectItem value="stock_first">Stock First</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {model === "payment_first"
                      ? "The customer pays first; stock is checked at dispatch."
                      : "Stock is reserved now and must be there before payment."}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between border-t pt-3 text-sm">
                <span className="text-muted-foreground">Currency</span>
                <span>{currency}</span>
              </div>
            </section>
          </div>
        </div>

        <FormActionBar>
          <Button
            type="submit"
            disabled={isSubmitting || !origin}
            data-tour="new-order-create"
            isLoading={isSubmitting}
            busyLabel="Creating"
            doneLabel="Created"
            isDone={saved.isDone}
          >
            Create order
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(ORDERS_HREF)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <span className="text-sm text-muted-foreground">
            {itemCount} item{itemCount !== 1 ? "s" : ""}
            {itemCount > 0 ? ` · ${money(subtotal, currency)}` : ""}
          </span>
        </FormActionBar>
      </form>

      {origin && (
        <VariantPickerSheet
          storeId={activeStoreId}
          locationId={origin.locationId}
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          title="Add products"
          description={`Stock at ${origin.name} · Prices in ${currency}`}
          requireStock={false}
          submitLabel="Add"
          onSubmit={handlePick}
        />
      )}

      <CustomItemModal
        key={customKey}
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        currency={currency}
        onSubmit={addCustom}
      />
    </section>
  );
}

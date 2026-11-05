"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { FormActionBar } from "@/shared/ui/form-action-bar";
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
import { DraftLineRow } from "@/shared/ui/draft-line-row";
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
 * Its own page rather than a sheet, laid out like New transfer: the order's
 * details up top, then its items, picked before saving. The order and its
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
  );

  const [customerId, setCustomerId] = useState<string | null>(null);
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
      toast.success("Order created");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      router.push(`/sales/orders/${created.id}`);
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

  return (
    <div className="max-w-4xl space-y-6">
      <BackButton href={ORDERS_HREF} label="Back to orders" />
      <h1 className="text-xl font-semibold">New order</h1>

      <form onSubmit={onSubmit} className="space-y-8">
        <section className="space-y-4">
          <div className="space-y-1.5">
            <Label>Customer (optional)</Label>
            <AdminCustomerCombobox
              allowAddNew
              storeId={activeStoreId}
              value={customerId ?? ""}
              onChange={(id) => setCustomerId(id || null)}
              placeholder="Select a customer (optional)"
              disabled={!activeStoreId}
            />
            {customerId && customer?.addresses?.length ? (
              <p className="text-xs text-muted-foreground">
                Shipping and billing address filled from this customer&apos;s
                saved address.
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Sales channel</Label>
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
              {CHANNEL_OPTIONS.map((opt) => {
                const selected = channel === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setChannel(opt.value as typeof channel)}
                    className={cn(
                      "flex cursor-pointer flex-col items-center gap-2 rounded-lg p-3 text-center transition-colors",
                      selected
                        ? "border border-primary bg-primary/10"
                        : "border border-secondary shadow-sm hover:bg-muted/50",
                    )}
                  >
                    {opt.type === "icon" ? (
                      <opt.Icon size={20} color={opt.color} />
                    ) : (
                      <AppImage
                        width={22}
                        height={22}
                        src={opt.src}
                        alt={opt.label}
                        className="h-[22px] w-[22px] object-contain"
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
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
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
                    <SelectItem value="payment_first">Payment First</SelectItem>
                    <SelectItem value="stock_first">Stock First</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Currency</Label>
              <p className="flex h-9 items-center text-sm">{currency}</p>
            </div>
          </div>
          {isCustomPlan && (
            <p className="-mt-2 text-xs text-muted-foreground">
              {model === "payment_first"
                ? "The customer pays first; stock is checked at dispatch."
                : "Stock is reserved now and must be there before payment."}
            </p>
          )}
        </section>

        <section className="overflow-hidden rounded-lg border">
          <div className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-2.5">
            <h2 className="text-base font-semibold">
              Items
              {itemCount > 0 && (
                <span className="ml-2 font-normal text-muted-foreground">
                  {itemCount}
                </span>
              )}
            </h2>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="clean"
                size="sm"
                onClick={() => {
                  setCustomKey((k) => k + 1);
                  setCustomOpen(true);
                }}
              >
                Add custom item
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setPickerOpen(true)}
                disabled={!origin}
              >
                Add products
              </Button>
            </div>
          </div>

          {itemCount === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              No items yet. Add products, or a custom item for anything that
              isn&apos;t one.
            </p>
          ) : (
            <div className="divide-y">
              {lines.map((l) => (
                <DraftLineRow
                  key={l.variantId}
                  name={l.productName ?? l.title ?? "Product"}
                  variantTitle={variantLabel(l.title)}
                  sku={l.sku}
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
                      ? `Only ${l.available} at ${origin?.name ?? "this location"}`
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
                <DraftLineRow
                  key={c.key}
                  name={c.name}
                  variantTitle="Custom item"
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
              <div className="flex justify-end gap-6 px-4 py-3 text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="w-32 text-right font-semibold">
                  {money(subtotal, currency)}
                </span>
                <span className="w-8" />
              </div>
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

        <FormActionBar>
          <Button type="submit" disabled={isSubmitting || !origin}>
            {isSubmitting ? "Creating…" : "Create order"}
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
    </div>
  );
}

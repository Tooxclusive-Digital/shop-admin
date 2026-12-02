"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import Image from "next/image";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useStores } from "@/features/settings/stores/core/hooks/use-stores";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";
import { useGetStoreLocations } from "@/features/inventory/core/hooks/use-inventory";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { usePersonLocations } from "@/features/location-access/use-person-locations";
import { useFormatMoney } from "@/shared/utils/format-money";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
import { Button } from "@/shared/ui/button";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { FilterChips } from "@/shared/ui/filter-chips";
import {
  CustomItemModal,
  CustomItemValue,
} from "@/shared/ui/custom-item-modal";
import {
  DiscountAmountModal,
  DiscountValue,
} from "@/shared/ui/discount-amount-modal";
import { ShippingFeeModal } from "@/shared/ui/shipping-fee-modal";
import { EditPriceModal } from "@/shared/ui/edit-price-modal";
import { ReviewOrderSheet } from "./review-order-sheet";
import {
  CompleteOrderModal,
  type ConfirmOptions,
} from "./complete-order-modal";
import { SaleCompleteModal } from "./sale-complete-modal";
import { PosCartLine } from "./pos-cart-line";
import { PosSearchInput } from "./pos-search-input";
import { ParkedSalesMenu } from "./parked-sales-menu";
import { TillSettingsModal } from "./till-settings-modal";
import { useAdminCustomerDetail } from "@/features/customers/hooks/use-admin-customers";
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
import { toast } from "sonner";
import {
  PiClipboardText,
  PiList,
  PiPauseCircle,
  PiPlus,
  PiTag,
  PiTrash,
  PiTruck,
  PiUserPlus,
  PiX,
} from "react-icons/pi";
import { cn } from "@/lib/utils";
import { usePOSVariants } from "../hooks/use-pos-variants";
import { BundlePickerSheet } from "./bundle-picker-sheet";
import type { ResolvedBundle } from "../utils/bundle-picks";
import { usePOSCategories } from "../hooks/use-pos-categories";
import { usePOSCheckout } from "../hooks/use-pos-checkout";
import { usePOSTax } from "../hooks/use-pos-tax";
import { MAX_PARKED_SALES, useParkedSales } from "../hooks/use-parked-sales";
import {
  posVariantTitle,
  posVariantSubtitle,
} from "../utils/pos-variant-label";
import {
  openSaleKey,
  readOpenSale,
  writeOpenSale,
} from "../utils/open-sale-storage";
import type {
  POSCartLine,
  POSCustomItem,
  POSDiscount,
  POSOrder,
  POSParkedSale,
  POSPaymentMethod,
  POSVariant,
} from "../types/pos.type";

/** At or under this, a tile's stock count turns amber, as on the POS app. */
const LOW_STOCK = 3;

const PAYMENT_METHOD_LABELS: Record<POSPaymentMethod, string> = {
  cash: "Cash",
  pos_machine: "Card (POS Machine)",
  bank_transfer: "Bank Transfer",
};

export function SalesTransactionClient() {
  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId, currentLocation, setCurrentLocationId } =
    useStoreScope();
  const { money } = useFormatMoney();

  const { stores } = useStores();
  const activeStore = stores.find((s) => s.id === activeStoreId);
  const currency = activeStore?.defaultCurrency ?? "NGN";

  const { data: subscription } = useGetMySubscription(session, axios);
  const isCustomPlan = isEnterprisePlan(subscription?.plan.name);

  const { data: locations = [], isLoading: locationsLoading } =
    useGetStoreLocations(activeStoreId, session, axios);

  // The till's tax choice and order type belong to the machine it stands
  // on: this browser keeps them per store. Its location doesn't any more: the till sells from where the
  // person is working (their account), docs/location-access/plan.md.
  const tillKey = `pos-till:${activeStoreId ?? "none"}`;
  const [taxChoice, setTaxChoice] = usePersistedState<"" | "apply" | "none">(
    `${tillKey}:tax`,
    "",
  );
  const [fulfillmentModel, setFulfillmentModel] = usePersistedState<
    "stock_first" | "payment_first"
  >(`${tillKey}:order-type`, "stock_first");

  // Retail locations only, when the store has any: the till sells off the
  // shop floor, and listing warehouses invites ringing a walk-in up
  // against stock that isn't there. A store with no retail location sells
  // from its warehouse, so then those are the list. Never inactive ones.
  const tillLocations = useMemo(() => {
    const active = locations.filter((l) => l.isActive !== false);
    const retail = active.filter(
      (l) => l.type === "retail" || l.type === "store",
    );
    return retail.length ? retail : active;
  }, [locations]);
  // Only the person's own locations; changing it here changes where
  // they're working, so the rest of the admin follows.
  const {
    mine: myTillLocations,
    preferredId,
    showPicker: showLocationPicker,
    loading: myLocationsLoading,
  } = usePersonLocations(tillLocations, (l) => l.locationId);
  const effectiveLocationId = preferredId ?? "";
  const noTillLocation =
    !locationsLoading && !myLocationsLoading && myTillLocations.length === 0;
  // The switcher can say a warehouse while the till, which only sells from
  // shops, sells from somewhere else. The till's location is behind the
  // menu button, so say so here when the two differ.
  const tillLocationName = myTillLocations.find(
    (l) => l.locationId === effectiveLocationId,
  )?.name;
  const workingElsewhere =
    tillLocationName && currentLocation?.id !== effectiveLocationId
      ? currentLocation?.name
      : null;

  const {
    variants,
    isLoading: variantsLoading,
    search,
    setSearch,
    findByCode,
  } = usePOSVariants(activeStoreId, effectiveLocationId || null);
  const searchRef = useRef<HTMLInputElement>(null);
  const { categories } = usePOSCategories(activeStoreId);
  const { tax: posTax, rate: taxRate } = usePOSTax(activeStoreId);
  const {
    parked,
    park,
    remove: removeParked,
  } = useParkedSales(tillKey, effectiveLocationId);

  const [activeCategoryId, setActiveCategoryId] = useState<string | "all">(
    "all",
  );

  const filteredVariants = useMemo(() => {
    if (activeCategoryId === "all") return variants;
    return variants.filter((v) => v.categoryIds.includes(activeCategoryId));
  }, [variants, activeCategoryId]);

  // Tab counts computed from the variants already on hand rather than
  // categories' own productCount — that field only comes back non-zero
  // from the /admin category-list endpoint (a heavier, differently-
  // scoped response), so every tab here read "0 items" regardless of
  // real content. This also matches what "All Product" already shows:
  // how many variants are actually sellable at this location, not how
  // many products the category has store-wide.
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of variants) {
      for (const categoryId of v.categoryIds) {
        counts.set(categoryId, (counts.get(categoryId) ?? 0) + 1);
      }
    }
    return counts;
  }, [variants]);

  const [cart, setCart] = useState<POSCartLine[]>([]);
  // A bundle tile tapped: the picker asks for its items before it's added.
  const [bundleToPick, setBundleToPick] = useState<POSVariant | null>(null);
  const [customItems, setCustomItems] = useState<POSCustomItem[]>([]);
  const [discounts, setDiscounts] = useState<POSDiscount[]>([]);
  const [shippingFee, setShippingFee] = useState(0);
  const [customerId, setCustomerId] = useState<string | null>(null);
  // Collapsed to a one-line "Customer: <name>" row plus a small Change
  // button once someone's picked — the full combobox stayed expanded
  // permanently before, which was the tallest thing in the panel for a
  // field most sales don't even use (walk-in is the common case).
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<POSPaymentMethod>("cash");
  // Until the cashier picks, the tax select shows its "Add Tax" label
  // rather than "No tax", so an untouched default doesn't read as a choice.
  const applyVat = taxChoice === "apply" && !!posTax;

  // Custom item / discount / shipping all use the same shared modals the
  // standalone order page uses (CustomItemModal, DiscountAmountModal,
  // ShippingFeeModal) — with local, not-yet-submitted state here instead
  // of an orderId to PATCH/POST against, since the till has no order
  // until checkout.
  const [customItemOpen, setCustomItemOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [shippingOpen, setShippingOpen] = useState(false);
  // Which cart line's price is being edited — same shared EditPriceModal
  // the standalone order's line-item editor uses (edit-order-item-price-
  // modal.tsx), but writing to unitPriceOverride on the local cart line
  // instead of PATCHing an order item that doesn't exist yet.
  const [editPriceVariantId, setEditPriceVariantId] = useState<string | null>(
    null,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<POSOrder | null>(null);
  // The parked sale waiting on "what about the cart?" before it can
  // replace a sale already in progress.
  const [resuming, setResuming] = useState<POSParkedSale | null>(null);

  const checkout = usePOSCheckout();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The open sale belongs to one store and location: the cart holds that
  // location's stock and pricing, and carrying it to another risks
  // checking out against the wrong inventory. It is also kept in this
  // browser (open-sale-storage.ts), so it comes back after the page
  // reloads; a window left in the background gets reloaded by the browser,
  // which used to lose any sale that hadn't been held.
  //
  // So whenever the store or location settles or changes, the cart becomes
  // that location's saved sale, or empty. The sale left behind stays saved
  // for its own location. Done during render rather than in an effect
  // (React's own recommended pattern for "adjust state when a prop/derived
  // value changes" — see https://react.dev/learn/you-might-not-need-an-effect),
  // tracked in state rather than a ref since this project's lint config
  // forbids reading/writing refs during render.
  const saleKey =
    activeStoreId && effectiveLocationId
      ? openSaleKey(tillKey, effectiveLocationId)
      : null;
  const [prevScope, setPrevScope] = useState<{
    storeId: string | null;
    locationId: string;
  } | null>(null);
  const scopeChanged =
    !prevScope ||
    prevScope.storeId !== (activeStoreId ?? null) ||
    prevScope.locationId !== effectiveLocationId;
  // Moved from one location to another with a sale open (not the scope
  // loading, when one side is blank).
  const leftSaleBehind =
    scopeChanged &&
    !!prevScope?.storeId &&
    !!prevScope.locationId &&
    !!saleKey &&
    (cart.length > 0 || customItems.length > 0);

  if (scopeChanged) {
    const saved = saleKey ? readOpenSale(saleKey) : null;
    setCart(saved?.cart ?? []);
    setCustomItems(saved?.customItems ?? []);
    setDiscounts(saved?.discounts ?? []);
    setShippingFee(saved?.shippingFee ?? 0);
    setCustomerId(saved?.customerId ?? null);
    setCustomerPickerOpen(false);
    setPrevScope({
      storeId: activeStoreId ?? null,
      locationId: effectiveLocationId,
    });
  }

  useEffect(() => {
    if (leftSaleBehind) {
      toast.info(
        "Store or location changed. The sale you had open is kept for where it was rung up.",
      );
    }
  }, [leftSaleBehind]);

  // Keep the open sale saved as it changes. Not while the store or
  // location is still loading: there's no key to save under.
  useEffect(() => {
    if (!saleKey) return;
    writeOpenSale(saleKey, {
      cart,
      customItems,
      discounts,
      shippingFee,
      customerId,
    });
  }, [saleKey, cart, customItems, discounts, shippingFee, customerId]);

  // Out of stock only blocks the sale when stock is confirmed upfront —
  // non-Enterprise plans are always stock_first, and Enterprise itself is
  // blocked unless they've switched to payment_first, which defers the
  // stock check to dispatch instead (see order-dispatch.service.ts on the
  // backend). The tiles and a scanned code both follow it.
  const isBlocked = (v: POSVariant) =>
    v.available <= 0 && (!isCustomPlan || fulfillmentModel === "stock_first");

  // A scanner types the label's code and presses Enter; so does a cashier
  // typing a code. An exact barcode or SKU match goes straight into the
  // cart and the box clears for the next scan. The box clears before the
  // lookup so a quick second scan isn't wiped, and gets the code back if
  // it matched nothing.
  const onSearchKeyDown = async (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const code = search.trim();
    if (!code) return;
    setSearch("");

    // Selected, so the next scan replaces it. flushSync puts the code in
    // the box before select() runs; otherwise select() can run first and
    // the next scan gets added on the end.
    const restore = () => {
      if (searchRef.current?.value) return;
      flushSync(() => setSearch(code));
      searchRef.current?.select();
    };

    let matches: POSVariant[];
    try {
      matches = await findByCode(code);
    } catch {
      toast.error("Couldn't look that code up. Check the connection.");
      restore();
      return;
    }

    const ids = new Set(matches.map((m) => m.id));
    if (ids.size === 0) {
      toast.error(`No product has the code ${code}`);
      restore();
      return;
    }
    if (ids.size > 1) {
      toast.info("More than one product has this code. Pick one below.");
      restore();
      return;
    }
    const variant = matches[0];
    if (isBlocked(variant)) {
      const name = [variant.productName, variant.title]
        .filter((p) => p && p !== "Default Title")
        .join(", ");
      toast.error(`${name || "That product"} is out of stock here`);
      return;
    }
    addToCart(variant);
  };

  // Keys pressed while nothing is focused (after tapping a tile or a cart
  // button) go to the search box, so a scan always lands there. Not while
  // a dialog, menu or list is open, or when typing in another field.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length !== 1 || e.key === " ") return;
      const input = searchRef.current;
      const target = e.target as HTMLElement | null;
      if (!input || target === input) return;
      if (target?.closest("input, textarea, select, [contenteditable='true']"))
        return;
      if (
        document.querySelector(
          "[role='dialog'], [role='alertdialog'], [role='menu'], [role='listbox']",
        )
      )
        return;
      // Focus moved before the key is typed, so it lands in the box,
      // replacing whatever search was left there.
      input.focus();
      input.select();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // Ready to scan when the till opens on a computer (not a touch screen,
  // where focusing would pop the on-screen keyboard up).
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) {
      searchRef.current?.focus();
    }
  }, []);

  const addToCart = (variant: POSVariant) => {
    if (variant.isBundle) {
      setBundleToPick(variant);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((l) => l.variantId === variant.id);
      if (existing) {
        return prev.map((l) =>
          l.variantId === variant.id ? { ...l, quantity: l.quantity + 1 } : l,
        );
      }
      return [
        {
          variantId: variant.id,
          variant,
          quantity: 1,
          unitPriceOverride: null,
        },
        ...prev,
      ];
    });
  };

  // A bundle line is keyed by its picks, so the same bundle with other
  // picks is a line of its own, and the same picks add to theirs.
  const addBundleToCart = (variant: POSVariant, picked: ResolvedBundle) => {
    const key = `${variant.id}|${picked.selections
      .map((s) => `${s.componentProductId}:${s.variantId}:${s.quantity}`)
      .sort()
      .join(",")}`;
    setCart((prev) => {
      if (prev.some((l) => l.variantId === key)) {
        return prev.map((l) =>
          l.variantId === key ? { ...l, quantity: l.quantity + 1 } : l,
        );
      }
      return [
        {
          variantId: key,
          variant: {
            ...variant,
            title: picked.summary,
            suggestedUnitPrice: picked.unitPrice,
          },
          quantity: 1,
          unitPriceOverride: null,
          bundle: {
            bundleProductId: variant.bundleProductId!,
            selections: picked.selections,
          },
        },
        ...prev,
      ];
    });
    setBundleToPick(null);
  };

  const updateQuantity = (variantId: string, quantity: number) => {
    setCart((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.variantId !== variantId)
        : prev.map((l) => (l.variantId === variantId ? { ...l, quantity } : l)),
    );
  };

  const removeLine = (variantId: string) =>
    setCart((prev) => prev.filter((l) => l.variantId !== variantId));

  const updateLinePrice = (variantId: string, unitPrice: number) =>
    setCart((prev) =>
      prev.map((l) =>
        l.variantId === variantId ? { ...l, unitPriceOverride: unitPrice } : l,
      ),
    );

  const lineTotal = (line: POSCartLine) =>
    (line.unitPriceOverride ?? line.variant.suggestedUnitPrice ?? 0) *
    line.quantity;

  const editPriceLine = editPriceVariantId
    ? (cart.find((l) => l.variantId === editPriceVariantId) ?? null)
    : null;

  const handleAddCustomItem = (item: CustomItemValue) => {
    setCustomItems((prev) => [...prev, item]);
  };

  const removeCustomItem = (index: number) =>
    setCustomItems((prev) => prev.filter((_, i) => i !== index));

  const updateCustomQuantity = (index: number, quantity: number) => {
    if (quantity <= 0) return removeCustomItem(index);
    setCustomItems((prev) =>
      prev.map((c, i) => (i === index ? { ...c, quantity } : c)),
    );
  };

  // POSDiscountDto is flat-amount-only (see pos.service.ts) — the shared
  // DiscountAmountModal also offers percent for parity with the
  // standalone order's discount editor, so a percent choice here is
  // converted to its flat amount against the current subtotal before
  // being stored, rather than threading a percent type through the
  // checkout payload the backend doesn't support.
  const handleAddDiscount = (discount: DiscountValue) => {
    const amount =
      discount.type === "percent"
        ? subtotal * (discount.value / 100)
        : discount.value;
    const label =
      discount.type === "percent"
        ? `Discount (${discount.value}%)`
        : "Discount";
    setDiscounts((prev) => [...prev, { label, amount }]);
  };

  const removeDiscountAt = (index: number) =>
    setDiscounts((prev) => prev.filter((_, i) => i !== index));

  const itemsSubtotal = useMemo(
    () => cart.reduce((sum, l) => sum + lineTotal(l), 0),
    [cart],
  );
  const customItemsSubtotal = useMemo(
    () => customItems.reduce((sum, c) => sum + c.unitPrice * c.quantity, 0),
    [customItems],
  );
  const discountTotal = useMemo(
    () => discounts.reduce((sum, d) => sum + d.amount, 0),
    [discounts],
  );
  const subtotal = itemsSubtotal + customItemsSubtotal;
  // As the backend charges it (calcDiscountedTotals): discounts come off
  // first, tax on what's left, then shipping, untaxed. Tax used to be on
  // the whole subtotal, so a discounted sale showed more than it charged.
  const netPreTax = Math.max(subtotal - discountTotal, 0);
  const tax = applyVat ? netPreTax * taxRate : 0;
  const total = netPreTax + tax + shippingFee;
  const totalLineCount = cart.length + customItems.length;
  const totalItemCount =
    cart.reduce((n, l) => n + l.quantity, 0) +
    customItems.reduce((n, c) => n + c.quantity, 0);
  // Prices are before tax, which is added on top.
  const priceSuffix = applyVat && posTax ? ` (excl. ${posTax.name})` : "";

  // Non-Enterprise plans never see the Order Type picker: their model is
  // always stock_first (see createManualOrder's Enterprise-only gate on
  // the backend). Enterprise starts on Stock First, a walk-in sale paid
  // and handed over at the counter, and keeps whatever this machine last
  // picked; the select shows it, so Payment First is never a surprise.
  const isPaymentFirst = isCustomPlan && fulfillmentModel === "payment_first";
  const completeButtonLabel = isPaymentFirst
    ? "Confirm Order"
    : "Complete Order";

  // Only for the review modal's summary line — the combobox itself only
  // needs the id, so this fetch is scoped to just when there's someone
  // to look up, reusing the same cached detail query the manual-order
  // form already hits for the selected customer's addresses.
  const { data: customerDetail } = useAdminCustomerDetail(
    customerId,
    session,
    axios,
  );
  const customerLabel = customerId
    ? [customerDetail?.firstName, customerDetail?.lastName]
        .filter(Boolean)
        .join(" ") ||
      customerDetail?.email ||
      null
    : null;
  const paymentMethodLabel =
    PAYMENT_METHOD_LABELS[paymentMethod] ?? paymentMethod;

  const hasItems = cart.length > 0 || customItems.length > 0;

  const clearSale = () => {
    setCart([]);
    setCustomItems([]);
    setDiscounts([]);
    setShippingFee(0);
    setCustomerId(null);
    setCustomerPickerOpen(false);
  };

  const currentSale = () => ({
    cart,
    customItems,
    discounts,
    shippingFee,
    customerId,
    customerLabel,
    total,
  });

  // Puts the sale aside so the till is free for the next customer, the
  // same as Hold on the POS app.
  const handleHold = () => {
    if (!park(currentSale())) {
      toast.error(
        `${MAX_PARKED_SALES} sales are already parked. Resume or discard one first.`,
      );
      return;
    }
    clearSale();
    setError(null);
    toast.success("Sale held. Pick it up again from Parked Sales.");
  };

  // Lines come back with the product as the grid has it now, where it's
  // loaded: a line with no price override is charged today's price at
  // checkout, so the cart should show that, not the price when parked.
  const restoreSale = (sale: POSParkedSale) => {
    setCart(
      sale.cart.map((l) => ({
        ...l,
        variant: variants.find((v) => v.id === l.variantId) ?? l.variant,
      })),
    );
    setCustomItems(sale.customItems);
    setDiscounts(sale.discounts);
    setShippingFee(sale.shippingFee);
    setCustomerId(sale.customerId);
    setCustomerPickerOpen(false);
    setError(null);
  };

  // Resuming replaces the cart, so a sale already in progress is held or
  // discarded first, never silently lost.
  const handleResume = (sale: POSParkedSale) => {
    if (hasItems) {
      setResuming(sale);
      return;
    }
    removeParked(sale.id);
    restoreSale(sale);
  };

  const resumeReplacing = (holdCurrent: boolean) => {
    if (!resuming) return;
    // One write either way: parking the current sale and taking the
    // resumed one off the list as two would have the second overwrite
    // the first.
    if (holdCurrent) park(currentSale(), resuming.id);
    else removeParked(resuming.id);
    restoreSale(resuming);
    setResuming(null);
  };

  const handleMakeOrder = async (options?: ConfirmOptions) => {
    if (!activeStoreId || !effectiveLocationId) {
      setError("Select a store and location before confirming payment");
      return;
    }
    setIsSubmitting(true);
    setError(null);

    const created = await checkout(
      {
        storeId: activeStoreId,
        originInventoryLocationId: effectiveLocationId,
        currency,
        applyVat,
        items: cart
          .filter((l) => !l.bundle)
          .map((l) => ({
            variantId: l.variantId,
            quantity: l.quantity,
            unitPrice: l.unitPriceOverride,
          })),
        bundleItems: cart
          .filter((l) => l.bundle)
          .map((l) => ({
            bundleProductId: l.bundle!.bundleProductId,
            quantity: l.quantity,
            selections: l.bundle!.selections,
            unitPrice: l.unitPriceOverride,
          })),
        customItems,
        discounts,
        shippingFee: shippingFee > 0 ? shippingFee : undefined,
        paymentMethod,
        customerId,
        fulfillmentModel: isCustomPlan ? fulfillmentModel : undefined,
        storeCreditAmount: options?.storeCreditAmount,
        ...(isPaymentFirst
          ? {
              amountPaid: options?.amountPaid ?? 0,
              holdStock: options?.holdStock ?? false,
            }
          : {}),
      },
      setError,
    );

    setIsSubmitting(false);
    if (created) {
      // useCreateMutation returns res.data as-is, which is the backend's
      // { status, data } envelope (ResponseInterceptor), not the
      // unwrapped order — without this, order.fulfillmentModel and every
      // other field read undefined (see the now-fixed empty-modal bug
      // this caused). Falls back to `created` itself in case a caller
      // ever gets an already-unwrapped shape, same pattern used
      // elsewhere in admin (tips-carousel.tsx) for this same hook.
      const order = ((created as { data?: POSOrder })?.data ??
        created) as POSOrder;
      clearSale();
      setCompleteOpen(false);

      if (order.fulfillmentModel === "payment_first") {
        // The hold is the cashier's choice; say how it went.
        if (order.holdError) {
          toast.error(`Stock wasn't held: ${order.holdError}`);
        } else if (order.stockHeld && order.holdShortfalls?.length) {
          toast.warning("Stock held, but some items are short here", {
            description: order.holdShortfalls
              .map((x) => `${x.name ?? "Item"}: ${x.quantity} short`)
              .join(" · "),
          });
        }
        // Money taken: the receipt and balance. None: the invoice is the
        // next step, waiting on the customer.
        if (order.paymentId) {
          setCompletedOrder(order);
        } else {
          toast.success("Order sent to invoice");
          router.push(`/sales/invoices/${order.invoiceId}`);
        }
      } else {
        setCompletedOrder(order);
      }
    } else if (error) {
      toast.error(error);
    }
  };

  // Fills the window, so the till never scrolls: from md, the top bar's
  // 50px and the page's 22px top and 24px bottom padding; below md, the
  // tab bar's clearance as well.
  return (
    <div className="flex h-[calc(100vh-148px)] gap-4 md:h-[calc(100vh-90px)]">
      {/* Product grid */}
      <div
        data-tour="till-products"
        className="flex h-full min-h-0 min-w-0 flex-1 flex-col gap-4"
      >
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-[38px] w-[38px] shrink-0"
            aria-label="Till settings"
            title="Till settings"
            onClick={() => setSettingsOpen(true)}
          >
            <PiList />
          </Button>
          <div className="flex-1">
            <PosSearchInput
              ref={searchRef}
              value={search}
              onChange={setSearch}
              onKeyDown={onSearchKeyDown}
              placeholder="Scan a barcode, or search products and SKU"
            />
          </div>
          <ParkedSalesMenu
            parked={parked}
            currency={currency}
            onResume={handleResume}
            onDiscard={removeParked}
          />
        </div>

        {workingElsewhere && (
          <p className="-mt-2 text-xs text-muted-foreground">
            The till sells from shops, so this sale comes from{" "}
            {tillLocationName}, not {workingElsewhere}.
          </p>
        )}

        <FilterChips
          value={activeCategoryId}
          onChange={setActiveCategoryId}
          scrollable
          chips={[
            { value: "all", label: "All Product", count: variants.length },
            ...categories.map((c) => ({
              value: c.id,
              label: c.name,
              count: categoryCounts.get(c.id) ?? 0,
            })),
          ]}
        />

        <ScrollArea className="min-h-0 flex-1 overflow-hidden rounded-lg">
          {noTillLocation ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              You don&apos;t work at a location in this store.
            </p>
          ) : !effectiveLocationId ? (
            <div className="flex flex-col items-center gap-3 p-8 text-center">
              <p className="text-sm text-muted-foreground">
                Select a location to see what&apos;s sellable there.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSettingsOpen(true)}
              >
                Choose location
              </Button>
            </div>
          ) : variantsLoading ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              Loading products…
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 pb-4 pr-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {/* First tile is always the custom-item add action, mirroring
                  the reference's "Add New Product" slot — an off-catalog
                  line (a service fee, a one-off item) belongs at the start
                  of the grid, not buried in the cart panel where it'd read
                  as a product-grid action in disguise. Opens the same
                  shared CustomItemModal the standalone order page uses,
                  not a sheet. Discount/shipping live next to the Detail
                  Order panel's own header instead — see below. */}
              <button
                type="button"
                onClick={() => setCustomItemOpen(true)}
                className="flex h-full min-h-38 flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <PiPlus size={22} />
                <span className="text-xs font-semibold">Add Custom Item</span>
              </button>

              {filteredVariants.length === 0 && (
                <p className="col-span-full flex items-center justify-center py-8 text-sm text-muted-foreground">
                  No products found.
                </p>
              )}

              {filteredVariants.map((v) => {
                const outOfStock = v.available <= 0;
                const lowStock = !outOfStock && v.available <= LOW_STOCK;
                const blocked = isBlocked(v);

                return (
                  <button
                    key={v.id}
                    type="button"
                    data-tour="till-product"
                    onClick={() => addToCart(v)}
                    disabled={blocked}
                    className={cn(
                      "flex flex-col overflow-hidden rounded-lg border text-left transition-colors hover:border-primary",
                      blocked && "opacity-50 cursor-not-allowed",
                    )}
                  >
                    <div className="relative h-32 w-full shrink-0 overflow-hidden bg-muted">
                      {v.imageUrl ? (
                        // Resized to the tile and loaded as it scrolls
                        // into view: the till draws up to 500 of these,
                        // and a plain <img> fetched every original photo
                        // at once before the grid was usable.
                        <Image
                          src={v.imageUrl}
                          alt={v.productName ?? v.title ?? ""}
                          fill
                          sizes="(min-width: 1280px) 220px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                          className="object-cover"
                        />
                      ) : (
                        <span className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
                          No image
                        </span>
                      )}
                      {/* Stock on the photo, as on the POS app: the count,
                          amber when it's running low, "Out" when there's
                          none. */}
                      <span
                        className={cn(
                          "absolute right-1.5 top-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                          outOfStock
                            ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400"
                            : lowStock
                              ? "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400"
                              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400",
                        )}
                        title={
                          outOfStock
                            ? "Out of stock"
                            : `${v.available} in stock`
                        }
                      >
                        {outOfStock ? "Out" : v.available}
                        <span className="sr-only">
                          {outOfStock ? " of stock" : " in stock"}
                        </span>
                      </span>
                    </div>
                    <div className="p-2">
                      <p className="truncate text-sm font-semibold">
                        {posVariantTitle(v)}
                      </p>
                      {posVariantSubtitle(v) && (
                        <p className="truncate text-xs text-muted-foreground">
                          {posVariantSubtitle(v)}
                        </p>
                      )}
                      <p className="mt-0.5 text-xs font-bold text-primary">
                        {money(v.suggestedUnitPrice ?? 0, currency)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Cart panel — a plain bordered column, not the shared Card
          primitive: Card bakes in py-6/gap-6 meant for dashboard-style
          content blocks, which just wastes width/height here that this
          till layout needs for the product grid instead. No title row —
          the cart itself is what this panel obviously is, so a "Detail
          Order" heading was just repeating the panel's own purpose. */}
      <div
        data-tour="till-cart"
        className="flex h-full min-h-0 w-[26rem] shrink-0 flex-col overflow-hidden"
      >
        <div className="border-b px-3 pb-3">
          {customerId && !customerPickerOpen ? (
            <div className="flex w-full items-center justify-between gap-2 text-sm">
              <span>
                <span className="text-muted-foreground">Customer: </span>
                <span className="font-medium">{customerLabel ?? "…"}</span>
              </span>
              <button
                type="button"
                onClick={() => setCustomerPickerOpen(true)}
                className="text-xs font-medium text-primary"
              >
                Change
              </button>
            </div>
          ) : (
            <Button
              type="button"
              size="sm"
              className="w-full"
              data-tour="till-add-customer"
              onClick={() => setCustomerPickerOpen(true)}
            >
              <PiUserPlus size={14} className="mr-1.5" />
              Add Customer
            </Button>
          )}
        </div>

        {customerPickerOpen && (
          <div className="px-3 pt-2.5">
            <AdminCustomerCombobox
              storeId={activeStoreId}
              value={customerId ?? ""}
              onChange={(id) => {
                setCustomerId(id || null);
                if (id) setCustomerPickerOpen(false);
              }}
              placeholder="Type or Select Customer"
              allowAddNew
            />
          </div>
        )}

        {hasItems && (
          <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
            <p className="text-xs font-bold uppercase text-muted-foreground">
              Cart — {totalItemCount} item{totalItemCount !== 1 ? "s" : ""}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-8 border-primary bg-primary/10 px-3 text-xs text-primary hover:bg-primary/15 hover:text-primary"
                data-tour="till-hold"
                onClick={handleHold}
                disabled={!effectiveLocationId || isSubmitting}
              >
                <PiPauseCircle />
                Hold
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-8 border-destructive/30 bg-destructive/10 px-3 text-xs text-destructive hover:bg-destructive/15 hover:text-destructive"
                data-tour="till-clear"
                onClick={() => setClearOpen(true)}
                disabled={isSubmitting}
              >
                <PiTrash />
                Clear
              </Button>
            </div>
          </div>
        )}

        <ScrollArea className="min-h-0 flex-1">
          {!hasItems ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              No items yet. Tap a product to add it.
            </p>
          ) : (
            <div className="pb-4">
              {customItems.map((item, index) => (
                <PosCartLine
                  key={`custom-${index}`}
                  name={item.name}
                  custom
                  unitPrice={money(item.unitPrice, currency)}
                  quantity={item.quantity}
                  total={money(item.unitPrice * item.quantity, currency)}
                  onDecrease={() =>
                    updateCustomQuantity(index, item.quantity - 1)
                  }
                  onIncrease={() =>
                    updateCustomQuantity(index, item.quantity + 1)
                  }
                  onRemove={() => removeCustomItem(index)}
                />
              ))}
              {cart.map((line) => {
                const subtitle = posVariantSubtitle(line.variant);
                return (
                  <PosCartLine
                    key={line.variantId}
                    name={`${posVariantTitle(line.variant)}${subtitle ? ` · ${subtitle}` : ""}`}
                    unitPrice={`${money(
                      line.unitPriceOverride ??
                        line.variant.suggestedUnitPrice ??
                        0,
                      currency,
                    )}${priceSuffix}`}
                    quantity={line.quantity}
                    total={money(lineTotal(line), currency)}
                    onDecrease={() =>
                      updateQuantity(line.variantId, line.quantity - 1)
                    }
                    onIncrease={() =>
                      updateQuantity(line.variantId, line.quantity + 1)
                    }
                    onEditPrice={() => setEditPriceVariantId(line.variantId)}
                    onRemove={() => removeLine(line.variantId)}
                  />
                );
              })}
            </div>
          )}
        </ScrollArea>

        <div className="space-y-2 border-t p-3">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 flex-1 px-2 text-xs"
              data-tour="till-discount"
              onClick={() => setDiscountOpen(true)}
            >
              <PiTag size={12} className="mr-1" />
              Discount
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 flex-1 px-2 text-xs"
              onClick={() => setShippingOpen(true)}
            >
              <PiTruck size={12} className="mr-1" />
              Shipping
            </Button>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-semibold">{money(subtotal, currency)}</span>
          </div>

          {discounts.map((d, index) => (
            <div
              key={index}
              className="flex items-center justify-between text-xs"
            >
              <span className="flex items-center gap-1 text-muted-foreground">
                {d.label}
                <button
                  type="button"
                  onClick={() => removeDiscountAt(index)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <PiX size={12} />
                </button>
              </span>
              <span className="font-semibold text-destructive">
                -{money(d.amount, currency)}
              </span>
            </div>
          ))}

          {/* After the discounts: tax is on what's left of them. */}
          {applyVat && posTax && (
            <div className="flex w-full items-center justify-between text-xs">
              <span className="text-muted-foreground">
                {posTax.name} ({(posTax.rateBps / 100).toFixed(2)}%)
              </span>
              <span className="font-semibold">{money(tax, currency)}</span>
            </div>
          )}

          {shippingFee > 0 && (
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 text-muted-foreground">
                Shipping
                <button
                  type="button"
                  onClick={() => setShippingFee(0)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <PiX size={12} />
                </button>
              </span>
              <span className="font-semibold">
                {money(shippingFee, currency)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-xs font-bold">
            <span>Total</span>
            <span className="flex items-center justify-between text-sm font-bold">
              {money(total, currency)}
            </span>
          </div>
        </div>

        <div className="px-3 pb-3">
          {error && (
            <p className="mb-2 flex items-center gap-1 text-xs text-destructive">
              <PiX size={12} /> {error}
            </p>
          )}

          <div className="flex gap-2">
            {/* All 5 or fewer lines are already fully visible in the cart
                panel without scrolling, so a separate review step is
                redundant until there's more than that to check. */}
            {totalLineCount > 5 && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-1/3"
                onClick={() => setReviewOpen(true)}
              >
                <PiClipboardText size={16} className="mr-1.5" />
                Review
              </Button>
            )}
            <Button
              className="flex-1"
              size="lg"
              data-tour="till-complete"
              disabled={
                (cart.length === 0 && customItems.length === 0) || isSubmitting
              }
              onClick={() => {
                // Payment First opens the same step: money is optional
                // there, and it asks whether to hold the stock.
                setCompleteOpen(true);
              }}
            >
              {completeButtonLabel}
            </Button>
          </div>
        </div>
      </div>

      <TillSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        showLocation={showLocationPicker}
        noLocation={noTillLocation}
        locations={myTillLocations}
        locationId={effectiveLocationId}
        locationsLoading={locationsLoading}
        onLocationChange={setCurrentLocationId}
        tax={posTax}
        taxChoice={taxChoice}
        onTaxChange={setTaxChoice}
        showOrderType={isCustomPlan}
        fulfillmentModel={fulfillmentModel}
        onFulfillmentChange={setFulfillmentModel}
      />

      <CustomItemModal
        open={customItemOpen}
        onClose={() => setCustomItemOpen(false)}
        currency={currency}
        onSubmit={handleAddCustomItem}
      />
      <DiscountAmountModal
        open={discountOpen}
        onClose={() => setDiscountOpen(false)}
        currency={currency}
        onSubmit={handleAddDiscount}
      />
      <ShippingFeeModal
        open={shippingOpen}
        onClose={() => setShippingOpen(false)}
        currency={currency}
        currentShipping={shippingFee}
        onSubmit={setShippingFee}
      />
      {editPriceLine && (
        <EditPriceModal
          open={!!editPriceVariantId}
          onClose={() => setEditPriceVariantId(null)}
          itemName={posVariantTitle(editPriceLine.variant)}
          currentUnitPrice={
            editPriceLine.unitPriceOverride ??
            editPriceLine.variant.suggestedUnitPrice ??
            0
          }
          currency={currency}
          onSubmit={(unitPrice) =>
            updateLinePrice(editPriceLine.variantId, unitPrice)
          }
        />
      )}
      <BundlePickerSheet
        bundle={bundleToPick}
        locationId={effectiveLocationId || null}
        currency={currency}
        onClose={() => setBundleToPick(null)}
        onAdd={addBundleToCart}
      />

      <ReviewOrderSheet
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        currency={currency}
        cart={cart}
        customItems={customItems}
        discounts={discounts}
        shippingFee={shippingFee}
        applyVat={applyVat}
        taxLabel={
          posTax
            ? `${posTax.name} (${(posTax.rateBps / 100).toFixed(2)}%)`
            : "Tax"
        }
        subtotal={subtotal}
        tax={tax}
        total={total}
        customerLabel={customerLabel}
        paymentMethodLabel={paymentMethodLabel}
      />
      <CompleteOrderModal
        open={completeOpen}
        onClose={() => setCompleteOpen(false)}
        currency={currency}
        total={total}
        paymentMethod={paymentMethod}
        onPaymentMethodChange={setPaymentMethod}
        onConfirm={handleMakeOrder}
        isSubmitting={isSubmitting}
        error={error}
        fulfillmentModel={isPaymentFirst ? "payment_first" : "stock_first"}
        customerId={customerId}
        locationName={
          myTillLocations.find((l) => l.locationId === effectiveLocationId)
            ?.name ?? null
        }
      />
      <SaleCompleteModal
        open={!!completedOrder}
        onClose={() => setCompletedOrder(null)}
        order={completedOrder}
      />
      <AlertDialog
        open={!!resuming}
        onOpenChange={(open) => !open && setResuming(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace the sale in the cart?</AlertDialogTitle>
            <AlertDialogDescription>
              Resuming a parked sale replaces what&apos;s in the cart. Hold the
              current sale to finish it later, or discard it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="border border-input bg-background text-destructive shadow-sm hover:bg-destructive/10"
              onClick={() => resumeReplacing(false)}
            >
              Discard and resume
            </AlertDialogAction>
            <AlertDialogAction onClick={() => resumeReplacing(true)}>
              Hold and resume
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear the cart?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes everything from the cart, along with its customer,
              discounts and shipping.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              data-tour="till-clear-confirm"
              onClick={() => {
                clearSale();
                setError(null);
              }}
            >
              Clear cart
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

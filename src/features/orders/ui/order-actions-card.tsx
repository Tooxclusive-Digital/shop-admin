"use client";

import { useState, useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDone } from "@/shared/hooks/use-done";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/shared/ui/form";
import { FormModal } from "@/shared/ui/form-modal";
import type { OrderWithItems } from "../types/order.type";
import {
  usePayOrder,
  useConvertToLayBuy,
  useRequestDispatch,
  useConfirmDispatch,
  useCancelDispatch,
  useCancelOrderWithRefund,
  useRefundFulfilledOrder,
  useDeleteManualOrder,
  useFulfillOrder,
  useFulfilmentOptions,
  useRecordOrderPayment,
  useHoldOrderStock,
  useReleaseOrderStock,
} from "../hooks/use-orders";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import { ConfirmOrderActionDialog } from "./confirm-order-action-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";
import { useGetPayments } from "@/features/finance/payments/hooks/use-payments";
import { minorToMajor } from "@/features/finance/invoices/schema/invoice.schema";
import { toast } from "sonner";
import {
  keptAsCreditMinor,
  useStoreCredit,
} from "@/features/customers/store-credit/use-store-credit";
import { OverpaymentCredit } from "@/features/customers/store-credit/overpayment-credit";
import { useFormatMoney } from "@/shared/utils/format-money";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useBillingPermissions } from "@/features/finance/hooks/use-billing-permissions";
import { RecordPaymentSheet } from "@/features/finance/invoices/ui/record-payment-modal";
import { IssueInvoiceSheet } from "@/features/finance/invoices/ui/issue-invoice-sheet";
import { useIssueInvoice } from "@/features/finance/invoices/hooks/use-invoices";
import { useOrderInvoice } from "../hooks/use-order-invoice";
import { ReceivedIntoField } from "@/features/finance/payments/ui/received-into-field";

// ── Record Payment modal ───────────────────────────────────────────────────────

const paymentSchema = z.object({
  amount: z
    .string()
    .min(1, "Amount is required")
    .refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0, {
      message: "Must be a valid amount greater than 0",
    }),
  method: z.enum([
    "bank_transfer",
    "cash",
    "pos",
    "card_manual",
    "other",
    "store_credit",
  ]),
  reference: z.string().optional(),
  note: z.string().optional(),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

function RecordPaymentModal({
  open,
  onClose,
  orderTotal,
  alreadyPaid,
  currency,
  onSubmit,
  isLoading,
  isDone,
  error,
  customerId,
  storeId,
}: {
  open: boolean;
  onClose: () => void;
  orderTotal: number;
  alreadyPaid?: number;
  currency?: string;
  onSubmit: (
    values: PaymentFormValues & {
      creditExtra?: boolean;
      bankAccountId?: string | null;
    },
  ) => void;
  isLoading: boolean;
  isDone: boolean;
  error?: string | null;
  /** The order's customer: their store credit can pay, and a payment for
   * more than is owed can be kept as their credit. */
  customerId?: string | null;
  /** The order's store: its accounts and the company-wide ones. */
  storeId?: string | null;
}) {
  const remaining = orderTotal - (alreadyPaid ?? 0);
  const { fromMinor } = useFormatMoney();
  const { data: credit } = useStoreCredit(open ? customerId : null);
  const creditMinor = credit?.balanceMinor ?? 0;
  const [creditExtra, setCreditExtra] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [bankAccountId, setBankAccountId] = useState<string | null>(null);
  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      amount: remaining > 0 ? remaining.toFixed(2) : "",
      method: "bank_transfer",
      reference: "",
      note: "",
    },
  });

  const methodValue = useWatch({ control: form.control, name: "method" });
  const amountValue = useWatch({ control: form.control, name: "amount" });

  // defaultValues above is only evaluated once, at first mount — if this
  // component mounts before orderPayments' first fetch resolves,
  // `remaining` is briefly the full orderTotal, and react-hook-form
  // freezes that as the default forever (form.reset() with no args
  // resets back to the same stale closure, not a fresh value). Re-sync
  // the amount to the real remaining balance every time the modal opens,
  // but not while it shows "Recorded", just before it closes.
  useEffect(() => {
    if (open && !isDone) {
      setCreditExtra(false);
      setLocalError(null);
      form.reset({
        amount: remaining > 0 ? remaining.toFixed(2) : "",
        method: "bank_transfer",
        reference: "",
        note: "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, remaining, isDone]);

  return (
    <FormModal
      open={open}
      title="Record Payment"
      submitLabel="Record Payment"
      busyLabel="Recording"
      doneLabel="Recorded"
      isDone={isDone}
      onClose={() => {
        form.reset();
        onClose();
      }}
      onSubmit={form.handleSubmit((values) => {
        const overpaid =
          remaining > 0 &&
          Math.round(parseFloat(values.amount) * 100) >
            Math.round(remaining * 100);
        if (overpaid && values.method === "store_credit") {
          return setLocalError("Store credit can't pay more than is owed.");
        }
        if (overpaid && !creditExtra) {
          return setLocalError(
            customerId
              ? "That's more than is owed. Tick the box to keep the extra as store credit, or lower the amount."
              : "That's more than is owed.",
          );
        }
        setLocalError(null);
        onSubmit({
          ...values,
          creditExtra: overpaid ? true : undefined,
          bankAccountId,
        });
      })}
      isSubmitting={isLoading}
    >
      <Form {...form}>
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <FormField
            name="amount"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Amount ({currency ?? "NGN"})</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0.01}
                    step={0.01}
                    placeholder="0.00"
                    {...field}
                  />
                </FormControl>
                {remaining > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Remaining balance: {remaining.toLocaleString()}{" "}
                    {currency ?? "NGN"}
                  </p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            name="method"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Payment method</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={(v) => {
                    field.onChange(v);
                    // Credit pays what it can: the balance, at most what's
                    // owed.
                    if (v === "store_credit") {
                      form.setValue(
                        "amount",
                        Math.min(creditMinor / 100, remaining).toFixed(2),
                      );
                    }
                  }}
                >
                  <FormControl>
                    <SelectTrigger size="default" className="w-full">
                      <SelectValue placeholder="Select method" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="pos">Card (POS machine)</SelectItem>
                    <SelectItem value="card_manual">Card (manual)</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                    {creditMinor > 0 && (
                      <SelectItem value="store_credit">Store credit</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {creditMinor > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {fromMinor(creditMinor, currency)} store credit available
                  </p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <ReceivedIntoField
          open={open}
          storeId={storeId}
          method={methodValue}
          value={bankAccountId}
          onChange={setBankAccountId}
          disabled={isLoading}
        />
        {!isDone && methodValue !== "store_credit" && remaining > 0 && (
          <OverpaymentCredit
            amount={parseFloat(amountValue) || 0}
            remaining={remaining}
            currency={currency}
            hasCustomer={!!customerId}
            checked={creditExtra}
            onCheckedChange={setCreditExtra}
          />
        )}
        <FormField
          name="reference"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Reference{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </FormLabel>
              <FormControl>
                <Input
                  placeholder="e.g. bank teller ref, receipt no."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {(localError || error) && (
          <p className="text-sm text-destructive">{localError || error}</p>
        )}
      </Form>
    </FormModal>
  );
}

/** The order's actions, for the page header. */
export function OrderActions({
  order,
  session,
  axios,
  canUpdate = false,
  canRefund = false,
  storeId,
  onStartReturn,
  hasOpenReturn = false,
  leading,
}: {
  order: OrderWithItems;
  session: Session | null;
  axios: AxiosInstance;
  canUpdate?: boolean;
  canRefund?: boolean;
  storeId: string;
  /** Opens StartReturnSheet — owned by order-details-client.tsx since
   * it needs order.items, which this card doesn't otherwise use. */
  onStartReturn?: () => void;
  /** A return already requested/open for this order — both Return and
   * Refund are hidden while one is in flight, since starting a second
   * return or a whole-order refund on top of an unprocessed one is
   * exactly the state confusion the two-button split was meant to
   * prevent. Resolve the open return first (see OrderReturnsCard). */
  hasOpenReturn?: boolean;
  /** Shown first in the row: the page's Edit order menu. */
  leading?: React.ReactNode;
}) {
  const payMut = usePayOrder(session, axios);
  const recordPaymentMut = useRecordOrderPayment(session, axios);
  const recorded = useDone();
  const cancelMut = useCancelOrderWithRefund(session, axios);
  const refundFulfilledMut = useRefundFulfilledOrder(session, axios);
  const layBuyMut = useConvertToLayBuy(session, axios);
  const requestDispatchMut = useRequestDispatch(session, axios);
  const confirmDispatchMut = useConfirmDispatch(session, axios);
  const cancelDispatchMut = useCancelDispatch(session, axios);
  const deleteMut = useDeleteManualOrder(session, axios);
  const fulfillMut = useFulfillOrder(session, axios);
  const holdMut = useHoldOrderStock(session, axios);
  const releaseMut = useReleaseOrderStock(session, axios);

  const { data: subscription } = useGetMySubscription(session, axios);
  const isCustomPlan = isEnterprisePlan(subscription?.plan.name);

  const { data: orderPayments = [] } = useGetPayments(
    { orderId: order.id, limit: 50, offset: 0 },
    session,
    axios,
  );
  // What's been paid less anything since kept as the customer's store
  // credit, which no longer counts toward this order.
  const { data: orderCredit } = useStoreCredit(order.customerId);
  const alreadyPaidMinor =
    orderPayments
      .filter((p) => p.status === "succeeded")
      .reduce((sum, p) => sum + (p.amountMinor ?? 0), 0) -
    keptAsCreditMinor(orderCredit?.entries, order.id);
  const alreadyPaid = Number(minorToMajor(alreadyPaidMinor));

  const [openDelete, setOpenDelete] = useState(false);
  const [openRequestDispatch, setOpenRequestDispatch] = useState(false);
  const [openFulfill, setOpenFulfill] = useState(false);
  const [openCancelDispatch, setOpenCancelDispatch] = useState(false);
  const [openCancel, setOpenCancel] = useState(false);
  const [openLayBuy, setOpenLayBuy] = useState(false);
  const [openRefundFulfilled, setOpenRefundFulfilled] = useState(false);

  const [openRecordPayment, setOpenRecordPayment] = useState(false);
  const [openRelease, setOpenRelease] = useState(false);

  // Enterprise uses dispatch; a store can also allow fulfilling directly
  // when the order's origin has the stock (Settings → Stores → General).
  const awaitingFulfilment =
    (order.status === "paid" || order.status === "lay_buy") && isCustomPlan;
  const { data: fulfilmentOptions } = useFulfilmentOptions(
    session,
    axios,
    order.id,
    awaitingFulfilment,
  );
  const canFulfilDirectly =
    !isCustomPlan ||
    (fulfilmentOptions?.directAllowed === true &&
      fulfilmentOptions.stockAtOrigin === true);
  // Enterprise records payments against the invoice. The order page takes
  // them too, as a shortcut to the same thing: the invoice stays the
  // record, so its balance, receipt and reports are as if staff had
  // gone to it. A draft invoice is issued first (choosing the bank
  // account it shows, as on the invoice page), then paid. Same rules as
  // the invoice page: who may issue or record payments, and no payments
  // here for an invoice kept in Zoho (paid there).
  const { permissions } = useAuthPermissions();
  const {
    canIssue: canIssueInvoice,
    canRecordPayment: canRecordInvoicePayment,
  } = useBillingPermissions(permissions);
  const invoiceStepsHere =
    isCustomPlan &&
    (canRecordInvoicePayment || canIssueInvoice) &&
    !["draft", "cancelled", "refunded", "partially_refunded"].includes(
      order.status,
    );
  const { data: orderInvoice, isFetched: orderInvoiceFetched } =
    useOrderInvoice(order.id, session, axios, invoiceStepsHere);
  const issueInvoice = useIssueInvoice(session, axios);
  const [openIssueInvoice, setOpenIssueInvoice] = useState(false);
  const showIssueInvoice =
    invoiceStepsHere && canIssueInvoice && orderInvoice?.status === "draft";
  const showInvoicePayment =
    invoiceStepsHere &&
    canRecordInvoicePayment &&
    !!orderInvoice &&
    (orderInvoice.status === "issued" ||
      orderInvoice.status === "partially_paid") &&
    Number(orderInvoice.balanceMinor ?? 0) > 0 &&
    !orderInvoice.zohoOrganizationId;
  const [openInvoicePayment, setOpenInvoicePayment] = useState(false);

  const directShortReason =
    isCustomPlan && fulfilmentOptions?.directAllowed
      ? fulfilmentOptions.reason
      : null;

  const isMutating =
    payMut.isPending ||
    recordPaymentMut.isPending ||
    cancelMut.isPending ||
    refundFulfilledMut.isPending ||
    layBuyMut.isPending ||
    requestDispatchMut.isPending ||
    cancelDispatchMut.isPending ||
    fulfillMut.isPending ||
    holdMut.isPending ||
    releaseMut.isPending ||
    deleteMut.isPending;

  const status = order.status;
  const isPaid = status === "paid" || status === "awaiting_dispatch";
  const isAwaitingDispatch = status === "awaiting_dispatch";
  const isLayBuy = status === "lay_buy";
  const isPendingPayment = status === "pending_payment";
  const isPendingWhatsapp = status === "pending_whatsapp";
  const isDraft = status === "draft";
  const isFulfilled = status === "fulfilled";
  // A partially refunded order still has un-refunded/un-returned lines
  // by definition — Return/Refund need to stay available on it the
  // same as a plain fulfilled order, or there's no way to act on what's
  // left after the first return (see the "On hold" state after
  // processing one — this is the fix for that dead end).
  const isPartiallyRefunded = status === "partially_refunded";

  const canRequestDispatch = isPaid || isLayBuy;
  const canCancelDispatch = isAwaitingDispatch;
  const showRequestDispatch =
    canRequestDispatch && !isAwaitingDispatch && isCustomPlan;
  const showFulfil =
    canRequestDispatch && !isAwaitingDispatch && canFulfilDirectly;
  const canConvertToLayBuy = isPendingPayment || isDraft;
  const canCancel =
    isPendingPayment ||
    isPendingWhatsapp ||
    isLayBuy ||
    isPaid ||
    isAwaitingDispatch;
  // An order with money on it (or a transfer waiting to be confirmed)
  // stays: deleting it would leave the payment belonging to nothing. The
  // backend refuses it too.
  const hasPayment = orderPayments.some(
    (p) => p.status === "succeeded" || p.status === "pending",
  );
  const canDelete = isDraft && !hasPayment;
  // Payment First holds nothing until dispatch unless someone holds it,
  // typically once a deposit is in, so it can't be sold elsewhere first.
  const canHoldStock =
    order.fulfillmentModel === "payment_first" &&
    !!order.originInventoryLocationId &&
    !isFulfilled &&
    !isPartiallyRefunded &&
    !["cancelled", "refunded"].includes(status);
  const stockHeld = canHoldStock && order.stockHeld === true;
  // Return stays available on a partially refunded order — it still
  // has un-returned lines by definition. Refund (the whole-order
  // shortcut) does not: the backend only accepts it on a plain
  // 'fulfilled' order (refundFulfilledOrder has no notion of what's
  // already been refunded line-by-line), so offering it here would
  // just surface a 400 after the fact.
  const canReturnOrRefund = (isFulfilled || isPartiallyRefunded) && canRefund;
  const canWholeOrderRefund = isFulfilled && canRefund;

  const cancelTitle = isPaid
    ? "Cancel & process refund?"
    : isAwaitingDispatch
      ? "Cancel order & dispatch?"
      : "Cancel this order?";

  const cancelDescription = isPaid
    ? "This order has already been paid. Cancelling it will mark it as refunded — you'll need to return the money to the customer manually outside the system."
    : isAwaitingDispatch
      ? "This will cancel the active dispatch request and the order. The warehouse will no longer need to process it."
      : isLayBuy
        ? "This will cancel the lay-buy order and release the reserved stock back to inventory."
        : "This will cancel the order and release any reserved stock back to inventory.";

  const cancelLabel = isPaid
    ? "Yes, cancel & mark as refunded"
    : "Yes, cancel order";

  // A WhatsApp checkout order has no invoice until it's paid. On
  // Enterprise, Record Payment here makes and issues it, then pays it.
  const whatsappAwaitingInvoice =
    isPendingWhatsapp &&
    invoiceStepsHere &&
    canRecordInvoicePayment &&
    orderInvoiceFetched &&
    !orderInvoice;
  // Only what applies now: a fulfilled order shows Return and Refund
  // and nothing else. The order's next step gets a solid button; a
  // single cancel or delete is a plain button, and only when two of
  // them apply do they fold under More actions.
  const showRecordPayment =
    ((isPendingPayment || isPendingWhatsapp || isDraft) && !isCustomPlan) ||
    whatsappAwaitingInvoice;
  const showLayBuy = canConvertToLayBuy && isCustomPlan;
  const holdStock = () =>
    holdMut.mutate(order.id, {
      onSuccess: (res) => {
        const short = res?.shortfalls ?? [];
        if (short.length === 0) {
          toast.success("Stock held for this order");
          return;
        }
        toast.warning(
          `Stock held, but ${short.length === 1 ? "one item is" : `${short.length} items are`} short at ${order.originLocationName ?? "this location"}`,
          {
            description: short
              .map((x) => `${x.name ?? "Item"}: ${x.quantity} short`)
              .join(" · "),
          },
        );
      },
      onError: (err) => toast.error((err as Error).message),
    });

  const extras = [
    canHoldStock &&
      !stockHeld && {
        key: "hold-stock",
        label: "Hold stock",
        destructive: false,
        onSelect: holdStock,
      },
    stockHeld && {
      key: "release-stock",
      label: "Release stock",
      destructive: false,
      onSelect: () => setOpenRelease(true),
    },
    showLayBuy && {
      key: "lay-buy",
      label: "Convert to Lay-buy",
      destructive: false,
      onSelect: () => setOpenLayBuy(true),
    },
    canCancel && {
      key: "cancel",
      label: isPaid ? "Cancel & Refund" : "Cancel Order",
      destructive: true,
      onSelect: () => setOpenCancel(true),
    },
    canDelete && {
      key: "delete",
      label: "Delete Order",
      destructive: true,
      onSelect: () => setOpenDelete(true),
    },
  ].filter(Boolean) as {
    key: string;
    label: string;
    destructive: boolean;
    onSelect: () => void;
  }[];
  const hint =
    canRequestDispatch && !isAwaitingDispatch && directShortReason
      ? `${directShortReason} Send it to the warehouse instead.`
      : canReturnOrRefund && hasOpenReturn
        ? "A return is already in progress. Process it below before starting another."
        : canReturnOrRefund && !canWholeOrderRefund
          ? "This order has already been partially refunded. Use Return for what's left."
          : stockHeld
            ? `Stock is held at ${order.originLocationName ?? "this order's location"}.`
            : null;

  const hasButtons =
    !!leading ||
    canCancelDispatch ||
    showRequestDispatch ||
    showFulfil ||
    showRecordPayment ||
    canReturnOrRefund ||
    extras.length > 0;

  return (
    <>
      {(hasButtons || hint) && (
        <div className="flex flex-col gap-1.5 md:items-end">
          <div className="flex flex-wrap items-center gap-2 md:justify-end">
            {leading}

            {canCancelDispatch && (
              <Button
                variant="clean"
                size="sm"
                disabled={!canUpdate || isMutating}
                onClick={() => setOpenCancelDispatch(true)}
              >
                Cancel Dispatch Request
              </Button>
            )}

            {showRequestDispatch && (
              <Button
                variant="default"
                size="sm"
                disabled={!canUpdate || isMutating}
                onClick={() => setOpenRequestDispatch(true)}
              >
                Request Dispatch
              </Button>
            )}

            {showFulfil && (
              <Button
                variant={showRequestDispatch ? "clean" : "default"}
                size="sm"
                disabled={!canUpdate || isMutating}
                onClick={() => setOpenFulfill(true)}
              >
                Fulfill Order
              </Button>
            )}

            {showIssueInvoice && (
              <Button
                variant="default"
                size="sm"
                disabled={isMutating || issueInvoice.isPending}
                onClick={() => setOpenIssueInvoice(true)}
              >
                Issue Invoice
              </Button>
            )}

            {showInvoicePayment && (
              <Button
                variant={
                  showRequestDispatch || showFulfil ? "clean" : "default"
                }
                size="sm"
                disabled={isMutating}
                onClick={() => setOpenInvoicePayment(true)}
                data-tour="order-record-payment"
              >
                Record Payment
              </Button>
            )}

            {showRecordPayment && (
              <Button
                variant="default"
                size="sm"
                disabled={!canUpdate || isMutating}
                onClick={() => setOpenRecordPayment(true)}
                data-tour="order-record-payment"
              >
                Record Payment
              </Button>
            )}

            {/* Shopify's order-page convention: "Return" and "Refund" as two
          plain buttons side by side. Return = items coming back, decided
          later per line; Refund = money going back now, no return
          record. Both stay visible but disabled while a return is open,
          and Refund also on a partially refunded order (the backend's
          whole-order shortcut only takes a plain 'fulfilled' order). */}
            {canReturnOrRefund && onStartReturn && (
              <Button
                variant="clean"
                size="sm"
                disabled={isMutating || hasOpenReturn}
                onClick={onStartReturn}
              >
                Return
              </Button>
            )}
            {canReturnOrRefund && (
              <Button
                variant="clean"
                size="sm"
                className="text-destructive"
                disabled={isMutating || hasOpenReturn || !canWholeOrderRefund}
                onClick={() => setOpenRefundFulfilled(true)}
              >
                Refund
              </Button>
            )}

            {extras.length === 1 && (
              <Button
                variant="clean"
                size="sm"
                className={
                  extras[0].destructive ? "text-destructive" : undefined
                }
                disabled={!canUpdate || isMutating}
                onClick={extras[0].onSelect}
              >
                {extras[0].label}
              </Button>
            )}

            {extras.length > 1 && (
              // modal={false}: a modal menu closing as a dialog opens can leave
              // the page unclickable.
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="clean"
                    size="sm"
                    disabled={!canUpdate || isMutating}
                  >
                    More actions
                    <ChevronDown className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {extras.map((x) => (
                    <DropdownMenuItem
                      key={x.key}
                      variant={x.destructive ? "destructive" : "default"}
                      onSelect={x.onSelect}
                    >
                      {x.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
          {hint && (
            <p className="max-w-xs text-xs text-muted-foreground md:text-right">
              {hint}
            </p>
          )}
        </div>
      )}

      {/* ── Dialogs ── */}

      <ConfirmOrderActionDialog
        open={openFulfill}
        onOpenChange={setOpenFulfill}
        title="Fulfill this order?"
        description="Stock will be deducted from inventory and the order will be marked as fulfilled."
        confirmLabel="Yes, fulfill order"
        isLoading={fulfillMut.isPending}
        error={(fulfillMut.error as Error)?.message}
        onConfirm={() =>
          fulfillMut.mutate(order.id, {
            onSuccess: () => setOpenFulfill(false),
          })
        }
      />

      <ConfirmOrderActionDialog
        open={openRequestDispatch}
        onOpenChange={setOpenRequestDispatch}
        title="Send to warehouse?"
        description="The warehouse team will be notified to pack and dispatch this order. You can cancel the request if needed before they confirm it."
        confirmLabel="Yes, send to warehouse"
        isLoading={requestDispatchMut.isPending}
        error={(requestDispatchMut.error as Error)?.message}
        onConfirm={() =>
          requestDispatchMut.mutate(
            { id: order.id, storeId },
            { onSuccess: () => setOpenRequestDispatch(false) },
          )
        }
      />

      <ConfirmOrderActionDialog
        open={openCancelDispatch}
        onOpenChange={setOpenCancelDispatch}
        title="Cancel dispatch request?"
        description="The warehouse will no longer process this order for dispatch. The order will return to its previous status and can be re-dispatched later."
        confirmLabel="Yes, cancel dispatch"
        isLoading={cancelDispatchMut.isPending}
        error={(cancelDispatchMut.error as Error)?.message}
        onConfirm={() =>
          cancelDispatchMut.mutate(
            { id: order.id },
            { onSuccess: () => setOpenCancelDispatch(false) },
          )
        }
      />

      <ConfirmOrderActionDialog
        open={openLayBuy}
        onOpenChange={setOpenLayBuy}
        title="Convert to lay-buy?"
        description="The customer will receive their items now and pay later. This is useful when a customer needs the goods before payment is complete."
        confirmLabel="Yes, convert to lay-buy"
        isLoading={layBuyMut.isPending}
        onConfirm={() =>
          layBuyMut.mutate(order.id, {
            onSuccess: () => setOpenLayBuy(false),
          })
        }
      />

      <ConfirmOrderActionDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        title="Delete this order?"
        description="This draft order will be permanently deleted and cannot be recovered. No stock or payments are affected."
        confirmLabel="Yes, delete order"
        confirmVariant="destructive"
        requireText={order.orderNumber}
        isLoading={deleteMut.isPending}
        error={(deleteMut.error as Error)?.message}
        onConfirm={() =>
          deleteMut.mutate(order.id, {
            onSuccess: () => setOpenDelete(false),
          })
        }
      />

      <ConfirmOrderActionDialog
        open={openCancel}
        onOpenChange={(open) => {
          console.log("isPaid:", isPaid, "status:", order.status);

          setOpenCancel(open);
          if (!open) cancelMut.reset();
        }}
        title={cancelTitle}
        description={cancelDescription}
        confirmLabel={cancelLabel}
        confirmVariant="destructive"
        requireText={order.orderNumber}
        isLoading={cancelMut.isPending}
        error={
          cancelMut.isError
            ? ((cancelMut.error as Error)?.message ?? "Unable to cancel order")
            : null
        }
        onConfirm={() =>
          cancelMut.mutate(
            {
              orderId: order.id,
              forceRefund: isPaid,
              refundNote: isPaid ? "Cancelled by admin" : undefined,
            },
            {
              onSuccess: () => {
                setOpenCancel(false);
                cancelMut.reset();
              },
            },
          )
        }
      />

      <ConfirmOrderActionDialog
        open={openRefundFulfilled}
        onOpenChange={(open) => {
          setOpenRefundFulfilled(open);
          if (!open) refundFulfilledMut.reset();
        }}
        title="Refund the whole order?"
        description="Use this only when every item is coming back with no line-by-line detail needed. It tags the order as refunded and returns everything to inventory at the original fulfillment location. It does not move any money — you'll need to refund the customer manually outside the system. For anything partial, or to exchange an item, use Return instead."
        confirmLabel="Yes, refund the whole order"
        confirmVariant="destructive"
        requireText={order.orderNumber}
        isLoading={refundFulfilledMut.isPending}
        error={
          refundFulfilledMut.isError
            ? ((refundFulfilledMut.error as Error)?.message ??
              "Unable to refund order")
            : null
        }
        onConfirm={() =>
          refundFulfilledMut.mutate(
            { orderId: order.id },
            {
              onSuccess: () => {
                setOpenRefundFulfilled(false);
                refundFulfilledMut.reset();
              },
            },
          )
        }
      />

      <ConfirmOrderActionDialog
        open={openRelease}
        onOpenChange={(open) => {
          setOpenRelease(open);
          if (!open) releaseMut.reset();
        }}
        title="Release held stock?"
        description="The stock held for this order goes back on sale and can be sold to other orders. It's checked again at dispatch."
        confirmLabel="Yes, release stock"
        isLoading={releaseMut.isPending}
        error={(releaseMut.error as Error)?.message}
        onConfirm={() =>
          releaseMut.mutate(order.id, {
            onSuccess: () => {
              setOpenRelease(false);
              toast.success("Held stock released");
            },
          })
        }
      />

      {orderInvoice && (
        <IssueInvoiceSheet
          open={openIssueInvoice}
          onOpenChange={setOpenIssueInvoice}
          isLoading={issueInvoice.isPending}
          storeId={orderInvoice.storeId ?? order.storeId}
          onConfirm={async (bankAccountId) => {
            try {
              await issueInvoice.mutateAsync({
                invoiceId: orderInvoice.id,
                input: { bankAccountId },
              });
              setOpenIssueInvoice(false);
              toast.success("Invoice issued");
            } catch (e) {
              const body = (
                e as { response?: { data?: { error?: { message?: string } } } }
              ).response?.data;
              toast.error(body?.error?.message ?? "Couldn't issue the invoice");
            }
          }}
        />
      )}

      {orderInvoice && (
        <RecordPaymentSheet
          open={openInvoicePayment}
          onClose={() => setOpenInvoicePayment(false)}
          invoiceId={orderInvoice.id}
          currency={orderInvoice.currency}
          defaultAmountMinor={Number(orderInvoice.balanceMinor ?? 0)}
          customerId={orderInvoice.customerId ?? order.customerId}
          storeId={orderInvoice.storeId ?? order.storeId ?? storeId}
        />
      )}

      <RecordPaymentModal
        open={openRecordPayment}
        onClose={() => {
          recorded.clear();
          setOpenRecordPayment(false);
          recordPaymentMut.reset();
        }}
        orderTotal={Number(order.total ?? 0)}
        alreadyPaid={alreadyPaid}
        currency={order.currency}
        customerId={order.customerId}
        storeId={order.storeId ?? storeId}
        onSubmit={(values) =>
          recordPaymentMut.mutate(
            {
              orderId: order.id,
              amount: parseFloat(values.amount),
              method: values.method,
              reference: values.reference || undefined,
              note: values.note || undefined,
              creditExtra: values.creditExtra,
              bankAccountId: values.bankAccountId,
            },
            {
              onSuccess: () =>
                recorded.show(() => {
                  setOpenRecordPayment(false);
                  recordPaymentMut.reset();
                }),
            },
          )
        }
        isLoading={recordPaymentMut.isPending}
        isDone={recorded.isDone}
        error={
          recordPaymentMut.isError
            ? ((recordPaymentMut.error as Error)?.message ?? null)
            : null
        }
      />
    </>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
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
} from "../hooks/use-orders";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import { ConfirmOrderActionDialog } from "./confirm-order-action-dialog";
import { H3 } from "@/shared/ui/typography";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";
import { useGetPayments } from "@/features/billing/payments/hooks/use-payments";
import { minorToMajor } from "@/features/billing/invoices/schema/invoice.schema";
import { toast } from "sonner";

// ── Record Payment modal ───────────────────────────────────────────────────────

const paymentSchema = z.object({
  amount: z
    .string()
    .min(1, "Amount is required")
    .refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0, {
      message: "Must be a valid amount greater than 0",
    }),
  method: z.enum(["bank_transfer", "cash", "card_manual", "other"]),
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
  error,
}: {
  open: boolean;
  onClose: () => void;
  orderTotal: number;
  alreadyPaid?: number;
  currency?: string;
  onSubmit: (values: PaymentFormValues) => void;
  isLoading: boolean;
  error?: string | null;
}) {
  const remaining = orderTotal - (alreadyPaid ?? 0);
  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      amount: remaining > 0 ? remaining.toFixed(2) : "",
      method: "bank_transfer",
      reference: "",
      note: "",
    },
  });

  // defaultValues above is only evaluated once, at first mount — if this
  // component mounts before orderPayments' first fetch resolves,
  // `remaining` is briefly the full orderTotal, and react-hook-form
  // freezes that as the default forever (form.reset() with no args
  // resets back to the same stale closure, not a fresh value). Re-sync
  // the amount to the real remaining balance every time the modal opens.
  useEffect(() => {
    if (open) {
      form.reset({
        amount: remaining > 0 ? remaining.toFixed(2) : "",
        method: "bank_transfer",
        reference: "",
        note: "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, remaining]);

  return (
    <FormModal
      open={open}
      title="Record Payment"
      submitLabel="Record Payment"
      onClose={() => {
        form.reset();
        onClose();
      }}
      onSubmit={form.handleSubmit(onSubmit)}
      isSubmitting={isLoading}
    >
      <Form {...form}>
        <FormField
          name="amount"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Amount ({currency ?? "NGN"})</FormLabel>
              <FormControl>
                <Input type="number" min={0.01} step={0.01} placeholder="0.00" {...field} />
              </FormControl>
              {remaining > 0 && (
                <p className="text-xs text-muted-foreground">
                  Remaining balance: {remaining.toLocaleString()} {currency ?? "NGN"}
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
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select method" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="card_manual">Card (manual)</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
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
                <Input placeholder="e.g. bank teller ref, receipt no." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </Form>
    </FormModal>
  );
}

export function OrderActionsCard({
  order,
  session,
  axios,
  canUpdate = false,
  canRefund = false,
  storeId,
  onStartReturn,
  hasOpenReturn = false,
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
}) {
  const payMut = usePayOrder(session, axios);
  const recordPaymentMut = useRecordOrderPayment(session, axios);
  const cancelMut = useCancelOrderWithRefund(session, axios);
  const refundFulfilledMut = useRefundFulfilledOrder(session, axios);
  const layBuyMut = useConvertToLayBuy(session, axios);
  const requestDispatchMut = useRequestDispatch(session, axios);
  const confirmDispatchMut = useConfirmDispatch(session, axios);
  const cancelDispatchMut = useCancelDispatch(session, axios);
  const deleteMut = useDeleteManualOrder(session, axios);
  const fulfillMut = useFulfillOrder(session, axios);

  const { data: subscription } = useGetMySubscription(session, axios);
  const isCustomPlan = isEnterprisePlan(subscription?.plan.name);

  const { data: orderPayments = [] } = useGetPayments(
    { orderId: order.id, limit: 50, offset: 0 },
    session,
    axios,
  );
  const alreadyPaidMinor = orderPayments
    .filter((p) => p.status === "succeeded")
    .reduce((sum, p) => sum + (p.amountMinor ?? 0), 0);
  const alreadyPaid = Number(minorToMajor(alreadyPaidMinor));

  const [openDelete, setOpenDelete] = useState(false);
  const [openRequestDispatch, setOpenRequestDispatch] = useState(false);
  const [openFulfill, setOpenFulfill] = useState(false);
  const [openCancelDispatch, setOpenCancelDispatch] = useState(false);
  const [openCancel, setOpenCancel] = useState(false);
  const [openLayBuy, setOpenLayBuy] = useState(false);
  const [openRefundFulfilled, setOpenRefundFulfilled] = useState(false);

  const [openRecordPayment, setOpenRecordPayment] = useState(false);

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
  const canDelete = isDraft;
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

  return (
    <div className="border rounded-lg p-2">
      <div>
        <H3 className="text-base mb-2 px-4">Actions</H3>
      </div>

      <div className="space-y-3 p-3">
        {canCancelDispatch && (
          <Button
            className="w-full"
            variant="outline"
            disabled={!canUpdate || isMutating}
            onClick={() => setOpenCancelDispatch(true)}
          >
            Cancel Dispatch Request
          </Button>
        )}

        {(isPendingPayment || isPendingWhatsapp || isDraft) && !isCustomPlan && (
          <Button
            className="w-full"
            variant="default"
            disabled={!canUpdate || isMutating}
            onClick={() => setOpenRecordPayment(true)}
          >
            Record Payment
          </Button>
        )}

        {canConvertToLayBuy && isCustomPlan && (
          <Button
            className="w-full"
            variant="outline"
            disabled={!canUpdate || isMutating}
            onClick={() => setOpenLayBuy(true)}
          >
            Convert to Lay-buy
          </Button>
        )}

        {canDelete && (
          <Button
            className="w-full"
            variant="destructive"
            disabled={!canUpdate || isMutating}
            onClick={() => setOpenDelete(true)}
          >
            Delete Order
          </Button>
        )}

        {/* Side by side when a store can do both, like Return/Refund. */}
        {(showRequestDispatch || showFulfil) && (
          <div
            className={
              showRequestDispatch && showFulfil
                ? "grid grid-cols-2 gap-2"
                : undefined
            }
          >
            {showRequestDispatch && (
              <Button
                className="w-full"
                variant="secondary"
                disabled={!canUpdate || isMutating}
                onClick={() => setOpenRequestDispatch(true)}
              >
                Request Dispatch
              </Button>
            )}

            {showFulfil && (
              <Button
                className="w-full"
                variant="secondary"
                disabled={!canUpdate || isMutating}
                onClick={() => setOpenFulfill(true)}
              >
                Fulfill Order
              </Button>
            )}
          </div>
        )}

        {canRequestDispatch && !isAwaitingDispatch && directShortReason ? (
          <p className="text-xs text-muted-foreground">
            {directShortReason} Send it to the warehouse instead.
          </p>
        ) : null}

        {canCancel && (
          <Button
            className="w-full"
            variant="destructive"
            disabled={!canUpdate || isMutating}
            onClick={() => setOpenCancel(true)}
          >
            {isPaid ? "Cancel & Refund" : "Cancel Order"}
          </Button>
        )}

        {/* Matches Shopify's own order-page convention — "Return" and
            "Refund" as two plain, adjacent buttons side by side, not one
            nested inside the other or qualified with extra words.
            Return = items coming back, decided later (restock/refund/
            exchange per line). Refund = money going back now, no return
            record. Both disabled (not hidden) while a return is
            already open — starting a second one is the state confusion
            the split was meant to prevent, but the buttons stay
            visible so it's clear the actions exist and why they're
            blocked. Refund also stays disabled on a partially refunded
            order even with no open return, since the backend's
            whole-order shortcut only understands a plain 'fulfilled'
            order — Return remains the only path once any line has
            already been touched. */}
        {canReturnOrRefund && (
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-2">
              {onStartReturn && (
                <Button
                  className="w-full"
                  variant="outline"
                  disabled={isMutating || hasOpenReturn}
                  onClick={onStartReturn}
                >
                  Return
                </Button>
              )}

              <Button
                className="w-full"
                variant="destructive"
                disabled={
                  isMutating || hasOpenReturn || !canWholeOrderRefund
                }
                onClick={() => setOpenRefundFulfilled(true)}
              >
                Refund
              </Button>
            </div>
            {hasOpenReturn ? (
              <p className="text-xs text-muted-foreground">
                A return is already in progress — process it below before
                starting another.
              </p>
            ) : !canWholeOrderRefund ? (
              <p className="text-xs text-muted-foreground">
                This order has already been partially refunded — use
                Return for what&apos;s left.
              </p>
            ) : null}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          All actions require confirmation to prevent mistakes.
        </p>
      </div>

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

      <RecordPaymentModal
        open={openRecordPayment}
        onClose={() => {
          setOpenRecordPayment(false);
          recordPaymentMut.reset();
        }}
        orderTotal={Number(order.total ?? 0)}
        alreadyPaid={alreadyPaid}
        currency={order.currency}
        onSubmit={(values) =>
          recordPaymentMut.mutate(
            {
              orderId: order.id,
              amount: parseFloat(values.amount),
              method: values.method,
              reference: values.reference || undefined,
              note: values.note || undefined,
            },
            {
              onSuccess: () => {
                setOpenRecordPayment(false);
                recordPaymentMut.reset();
                toast.success("Payment recorded");
              },
            },
          )
        }
        isLoading={recordPaymentMut.isPending}
        error={
          recordPaymentMut.isError
            ? ((recordPaymentMut.error as Error)?.message ?? null)
            : null
        }
      />
    </div>
  );
}

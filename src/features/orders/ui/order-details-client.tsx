"use client";

import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { FaBoxOpen } from "react-icons/fa";
import PageHeader from "@/shared/ui/page-header";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { FaRegEdit } from "react-icons/fa";
import type { OrderWithItems } from "../types/order.type";
import { useGetOrder } from "../hooks/use-orders";
import { OrderItemsCard } from "./order-items-card";
import { OrderAddressCard, customerContact } from "./order-address-card";
import { OrderCustomerCard } from "./order-customer-card";
import { OrderCustomerContactCard } from "./order-customer-contact-card";
import { useCustomerPermissions } from "@/features/customers/hooks/use-customer-permissions";
import { useAdminCustomerDetail } from "@/features/customers/hooks/use-admin-customers";
import { OrderActions } from "./order-actions-card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { OrderAuditCard } from "./order-audit-card";
import { useFormatMoney } from "@/shared/utils/format-money";
import { Button } from "@/shared/ui/button";
import { useState } from "react";
import { AddManualOrderItemsSheet } from "./add-manual-order-items-modal";
import { useManualOrders } from "../hooks/use-manual-orders";
import { EditOrderCustomerShippingModal } from "./edit-order-customer-shipping-modal";
import { StockWarning } from "./stock-warning";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useOrderPermissions } from "../hooks/use-order-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ApplyDiscountSheet } from "./apply-discount-modal";
import { BackButton } from "@/shared/ui/back-button";
import { EditShippingFeeModal } from "./edit-shipping-fee-modal";
import { EditOrderDeliveryModal } from "./edit-order-delivery-modal";
import { OrderDeliveryText } from "./order-delivery-text";
import { EditOriginLocationModal } from "./edit-origin-location-modal";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { OrderPaymentsCard } from "./order-payments-card";
import { OrderReturnsCard } from "./order-returns-card";
import { StartReturnSheet } from "./start-return-sheet";
import { useGetReturns, useGetOrderRefunds } from "../hooks/use-returns";
import { minorToMajor } from "@/features/billing/invoices/schema/invoice.schema";
import { LoyaltyOrderCard } from "./loyalty-order-card";
import { ChannelBadge } from "./order-channel-badge";
import {
  getOrderStatusLabel,
  getOrderStatusVariant,
} from "@/shared/lib/status-variants";

function StatusBadge({ status }: { status: OrderWithItems["status"] }) {
  return (
    <Badge variant={getOrderStatusVariant(status)}>
      {getOrderStatusLabel(status)}
    </Badge>
  );
}

export default function OrderDetailsClient({ orderId }: { orderId: string }) {
  const { permissions, session, status: authStatus } = useAuthPermissions();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const [discountOpen, setDiscountOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [editCustomerShippingOpen, setEditCustomerShippingOpen] =
    useState(false);
  const [shippingOpen, setShippingOpen] = useState(false);
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [originLocationOpen, setOriginLocationOpen] = useState(false);
  const [startReturnOpen, setStartReturnOpen] = useState(false);
  const { money } = useFormatMoney();

  const { data, isLoading } = useGetOrder(session, axios, orderId);

  const { canRead, canUpdate, canRefund } = useOrderPermissions(permissions);
  const { canRead: canReadCustomers } = useCustomerPermissions(permissions);
  // The order's customer, for the address cards when the order has no
  // address (an in-store order). The Customer card reads the same
  // query, so it's fetched once.
  const { data: orderCustomer } = useAdminCustomerDetail(
    canReadCustomers && data?.customerId ? data.customerId : null,
    session,
    axios,
  );
  const orderCustomerContact = customerContact(orderCustomer);

  // Lifted here (rather than fetched inside OrderReturnsCard alone) so
  // OrderActions can also see whether a return is already open —
  // both Return and Refund need to hide while one is in flight.
  const { data: returns = [] } = useGetReturns(
    session,
    axios,
    canRefund ? orderId : undefined,
  );
  const hasOpenReturn = returns.some(
    (r) => r.status === "requested" || r.status === "open",
  );

  // order.total is never adjusted by a refund or an exchange — Refunds/
  // ReturnsService deliberately leave it as the original sale amount
  // (see docs/pos-gaps/refund-plan.md) and only move status. Computed
  // here from the refund records themselves so the summary card can
  // show what's actually still owed/received, not just what was
  // originally sold.
  const { data: refunds = [] } = useGetOrderRefunds(
    session,
    axios,
    canRefund ? orderId : undefined,
  );
  const totalRefundedMinor = refunds.reduce(
    (sum, r) => sum + (r.amountMinor ?? 0),
    0,
  );
  const totalRefunded = Number(minorToMajor(totalRefundedMinor));

  // Derive canCheckStock safely — data may still be undefined here,
  // so we use optional chaining. The hook itself gates on the boolean.
  const canCheckStock =
    canRead &&
    !!data &&
    data.channel !== "online" &&
    data.status !== "fulfilled" &&
    data.status !== "cancelled";

  // All hooks must be called unconditionally before any early return
  const { data: subscription } = useGetMySubscription(session, axios);
  const isEnterprise = isEnterprisePlan(subscription?.plan.name);

  const { createManualPayment, stockCheck } = useManualOrders(
    orderId,
    data?.status === "pending_payment" ? "Invoice synced" : "Invoice created",
    canCheckStock,
  );

  // Early returns after all hooks
  if (authStatus === "loading" || isLoading) return <Loading />;
  if (!data) {
    return (
      <EmptyState
        icon={<FaBoxOpen />}
        title="Order not found"
        description="This order may have been deleted, or the link is no longer valid."
        primaryAction={{ label: "Back to orders", href: "/sales/orders" }}
      />
    );
  }

  const order = data;
  const billingOrShipping = order.billingAddress ?? order.shippingAddress;
  const insufficientItems =
    stockCheck.data?.items.filter((i) => !i.sufficient) ?? [];

  // partially_refunded behaves like fulfilled/refunded for editing
  // purposes (no adding items, changing addresses, etc. on an order
  // that's already had a return processed) — but, like fulfilled, it
  // still needs OrderActions mounted so a second return/refund on
  // whatever's left is possible. See the special-case in that card's
  // own mount condition below.
  const isLocked = [
    "fulfilled",
    "cancelled",
    "refunded",
    "partially_refunded",
  ].includes(order.status);
  // Dispatch pending confirmation at the current location — changing it
  // now would desync the dispatch record from where goods are picked.
  const canChangeOriginLocation =
    !isLocked && order.status !== "awaiting_dispatch";
  // Paid in full or with the warehouse: the backend refuses item, discount
  // and shipping changes then (they would rewrite the invoice the payment
  // was recorded on), so they aren't offered. Addresses can still change.
  const totalsLocked =
    isLocked ||
    order.status === "paid" ||
    order.status === "awaiting_dispatch";
  // Delivery, Pickup or In store can still be put right after the sale;
  // only the fee follows totalsLocked.
  const canEditDelivery = canUpdate && order.status !== "cancelled";

  const handleCreateManualPayment = () => {
    try {
      setIsSubmitting(true);
      createManualPayment();
    } catch (error) {
      console.error("Error creating manual payment:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="space-y-6">
      <BackButton href="/sales/orders" label="Back to orders" />

      <PageHeader
        title={`Order ${order.orderNumber}`}
        description="Order details and actions."
        tooltip="On hold = pending payment. Completed = fulfilled."
      >
        {(!isLocked ||
          order.status === "fulfilled" ||
          order.status === "partially_refunded") && (
          <OrderActions
            order={order}
            session={session}
            axios={axios}
            canUpdate={canUpdate}
            canRefund={canRefund}
            storeId={activeStoreId as string}
            onStartReturn={
              canRefund ? () => setStartReturnOpen(true) : undefined
            }
            hasOpenReturn={hasOpenReturn}
            leading={
              order.channel !== "online" && !totalsLocked ? (
                // modal={false}: a modal menu closing as a sheet opens can
                // leave the page unclickable.
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button variant="clean" size="sm">
                      Edit order
                      <ChevronDown className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    {(order.sourceType === "manual" ||
                      order.sourceType === "quote") && (
                      <DropdownMenuItem onSelect={() => setIsOpen(true)}>
                        Add Item
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onSelect={() => setDiscountOpen(true)}>
                      Discount
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setShippingOpen(true)}>
                      Shipping
                    </DropdownMenuItem>
                    {order.status === "pending_payment" && (
                      <DropdownMenuItem
                        disabled={isSubmitting}
                        onSelect={handleCreateManualPayment}
                      >
                        Sync Invoice
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null
            }
          />
        )}
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div className="space-y-1">
                <CardTitle className="text-base">Order summary</CardTitle>
              </div>
              <StatusBadge status={order.status} />
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <div className="text-xs text-muted-foreground">Channel</div>
                  <div className="text-sm">
                    <ChannelBadge channel={order.channel} />
                  </div>
                </div>

                <div>
                  <div className="text-xs text-muted-foreground">Delivery</div>
                  <div className="flex items-center gap-2 text-sm">
                    <OrderDeliveryText order={order} empty="Not set" />
                    {canEditDelivery && (
                      <button
                        type="button"
                        onClick={() => setDeliveryOpen(true)}
                        className="text-muted-foreground hover:text-foreground"
                        aria-label="Edit delivery"
                      >
                        <FaRegEdit className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-muted-foreground">Created</div>
                  <div className="text-sm">
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleString()
                      : "—"}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-muted-foreground">
                    Fulfillment location
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    {order.originLocationName ?? "—"}
                    {canUpdate && canChangeOriginLocation && (
                      <button
                        type="button"
                        onClick={() => setOriginLocationOpen(true)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <FaRegEdit className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm text-muted-foreground">
                    Subtotal
                  </span>
                  <span className="text-sm">
                    {money(order.subtotal, order.currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm text-muted-foreground">
                    Shipping
                  </span>
                  <span className="text-sm">
                    {money(order.shippingTotal, order.currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm text-muted-foreground">Tax</span>
                  <span className="text-sm">
                    {money(order.taxTotal, order.currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm text-muted-foreground">
                    Discount
                  </span>
                  <span className="text-sm">
                    {money(order.discountTotal, order.currency)}
                  </span>
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Total</span>
                <span className="text-base font-semibold">
                  {money(order.total, order.currency)}
                </span>
              </div>

              {/* Only shown once something's actually been refunded —
                  order.total itself never changes (see the comment on
                  totalRefundedMinor above), so this is the only place
                  on the page that reflects it. */}
              {totalRefundedMinor > 0 && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-destructive">
                      Refunded
                    </span>
                    <span className="text-sm text-destructive">
                      −{money(totalRefunded, order.currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Net</span>
                    <span className="text-base font-semibold">
                      {money(
                        Number(order.total ?? 0) - totalRefunded,
                        order.currency,
                      )}
                    </span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <OrderItemsCard
            currency={order.currency}
            items={order.items ?? []}
            orderId={order.id}
            isLocked={totalsLocked}
          />

          <OrderAuditCard events={order.events ?? []} />
        </div>

        <div className="space-y-6">
          <OrderCustomerContactCard
            customerId={order.customerId}
            address={billingOrShipping}
            canReadCustomers={canReadCustomers}
          />
          <StockWarning
            insufficientItems={insufficientItems}
            fulfillmentModel={stockCheck.data?.fulfillmentModel}
          />
          {/* Near the top, not after Payments — an open return
              with a Process button waiting on it is the most actionable
              thing on this page while one exists, not something to
              bury below the fold. */}
          {canRefund && (
            <OrderReturnsCard orderId={order.id} returns={returns} />
          )}
          {!isLocked && order.customerId && (
            <LoyaltyOrderCard
              orderId={order.id}
              customerId={order.customerId}
              currency={order.currency}
            />
          )}
          {!isEnterprise && (
            <OrderPaymentsCard
              orderId={order.id}
              orderTotal={Number(order.total ?? 0)}
              currency={order.currency}
              session={session}
              axios={axios}
            />
          )}
          {/* Counter sales don't collect a shipping/billing address on
              the order itself — the customer was right there — but the
              customer picked at the till may still have one on file, so
              OrderCustomerCard renders the same Shipping/Billing
              address grid, sourced from the customer record instead of
              the order. */}
          {order.channel === "pos" ? (
            order.customerId && (
              <OrderCustomerCard
                customerId={order.customerId}
                canUpdate={canUpdate}
              />
            )
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1">
              <OrderAddressCard
                title="Shipping address"
                address={order.shippingAddress}
                contact={orderCustomerContact}
                editable
                onEdit={() => setEditCustomerShippingOpen(true)}
                canUpdate={canUpdate && !isLocked}
              />

              <OrderAddressCard
                title="Billing address"
                address={billingOrShipping}
                contact={orderCustomerContact}
                editable
                onEdit={() => setEditCustomerShippingOpen(true)}
                canUpdate={canUpdate && !isLocked}
              />
            </div>
          )}
        </div>
      </div>

      <AddManualOrderItemsSheet
        open={isOpen}
        onClose={() => setIsOpen(false)}
        orderId={order.id}
        locationId={order.originInventoryLocationId}
        locationName={order.originLocationName}
        currency={order.currency}
        rows={[]}
      />

      <EditOrderCustomerShippingModal
        open={editCustomerShippingOpen}
        onClose={() => setEditCustomerShippingOpen(false)}
        orderId={order.id}
        storeId={order.storeId ?? null}
      />

      <ApplyDiscountSheet
        open={discountOpen}
        onClose={() => setDiscountOpen(false)}
        orderId={order.id}
        subtotal={order.subtotal as string | number}
        currency={order.currency}
        currentDiscount={order.discountTotal}
      />

      <EditShippingFeeModal
        open={shippingOpen}
        onClose={() => setShippingOpen(false)}
        orderId={order.id}
        currentShipping={order.shippingTotal}
        currency={order.currency}
      />

      {deliveryOpen && (
        <EditOrderDeliveryModal
          onClose={() => setDeliveryOpen(false)}
          order={order}
          feeLocked={totalsLocked}
        />
      )}

      <EditOriginLocationModal
        open={originLocationOpen}
        onClose={() => setOriginLocationOpen(false)}
        orderId={order.id}
        currentLocationId={order.originInventoryLocationId}
        currentLocationName={order.originLocationName}
      />

      <StartReturnSheet
        open={startReturnOpen}
        onClose={() => setStartReturnOpen(false)}
        orderId={order.id}
        items={order.items ?? []}
        currency={order.currency}
      />
    </section>
  );
}

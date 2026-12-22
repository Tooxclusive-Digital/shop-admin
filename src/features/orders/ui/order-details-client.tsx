"use client";

import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { channelColor } from "@/shared/config/channel-colors";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { FaBoxOpen } from "react-icons/fa";
import PageHeader from "@/shared/ui/page-header";
import { Badge } from "@/shared/ui/badge";
import { Fact, FactList } from "@/shared/ui/fact-list";
import type { OrderWithItems } from "../types/order.type";
import { useGetOrder } from "../hooks/use-orders";
import { OrderItemsCard } from "./order-items-card";
import { OrderGatherCard } from "./order-gather-card";
import {
  OrderAddressCard,
  customerContact,
  isSameAddress,
} from "./order-address-card";
import { OrderCustomerCard } from "./order-customer-card";
import { OrderCustomerContactCard } from "./order-customer-contact-card";
import { useCustomerPermissions } from "@/features/customers/hooks/use-customer-permissions";
import { OrderActions } from "./order-actions-card";
import { CopyReviewLinkButton } from "@/features/products/reviews/ui/copy-review-link-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  CalendarDays,
  ChevronDown,
  MapPin,
  Pencil,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { format } from "date-fns";
import { OrderAuditCard } from "./order-audit-card";
import { useFormatMoney } from "@/shared/utils/format-money";
import { Button } from "@/shared/ui/button";
import { useState } from "react";
import { AddManualOrderItemsSheet } from "./add-manual-order-items-modal";
import { useManualOrders } from "../hooks/use-manual-orders";
import { EditOrderCustomerShippingModal } from "./edit-order-customer-shipping-modal";
import { StockWarning } from "./stock-warning";
import { OrderDeliveryPanel } from "@/features/deliveries/ui/order-delivery-panel";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useOrderPermissions } from "../hooks/use-order-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ApplyDiscountSheet } from "./apply-discount-modal";
import { BackButton } from "@/shared/ui/back-button";
import { EditShippingFeeModal } from "./edit-shipping-fee-modal";
import { EditOrderDeliveryModal } from "./edit-order-delivery-modal";
import { EditOrderChannelModal } from "./edit-order-channel-modal";
import { OrderDeliveryText } from "./order-delivery-text";
import { EditOriginLocationModal } from "./edit-origin-location-modal";
import { OrderPaymentsCard } from "./order-payments-card";
import { OrderReturnsCard } from "./order-returns-card";
import { StartReturnSheet } from "./start-return-sheet";
import { useGetReturns, useGetOrderRefunds } from "../hooks/use-returns";
import { minorToMajor } from "@/features/finance/invoices/schema/invoice.schema";
import { LoyaltyOrderCard } from "./loyalty-order-card";
import { ChannelBadge } from "./order-channel-badge";
import {
  getOrderStatusLabel,
  getOrderStatusVariant,
} from "@/shared/lib/status-variants";
import { DeliveredMark, isDelivered } from "./delivered-mark";
import { usePlanFeature } from "@/features/subscription/hooks/use-plan-feature";
import { useOrderDelivery } from "@/features/deliveries/hooks/use-deliveries";

function StatusBadge({
  status,
  deliveryStatus,
}: {
  status: OrderWithItems["status"];
  deliveryStatus?: string | null;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Badge variant={getOrderStatusVariant(status)}>
        {getOrderStatusLabel(status)}
      </Badge>
      {isDelivered(status, deliveryStatus) && <DeliveredMark />}
    </span>
  );
}

/** The pencil beside a summary value that can still change. */
function EditIconButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-muted-foreground hover:text-foreground"
      aria-label={label}
    >
      <Pencil className="size-3.5" />
    </button>
  );
}

function MoneyRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">{children}</span>
    </div>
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
  const [channelOpen, setChannelOpen] = useState(false);
  const [originLocationOpen, setOriginLocationOpen] = useState(false);
  const [startReturnOpen, setStartReturnOpen] = useState(false);
  const { money } = useFormatMoney();

  const { data, isLoading } = useGetOrder(session, axios, orderId);

  const { canRead, canUpdate, canRefund } = useOrderPermissions(permissions);
  const { canRead: canReadCustomers } = useCustomerPermissions(permissions);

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

  // Its delivery, for the "Delivered" badge (the panel below reads the same).
  const { hasAccess: deliveriesOn } = usePlanFeature("deliveries");
  const { data: delivery } = useOrderDelivery(
    orderId,
    deliveriesOn && data?.deliveryMethodType === "shipping",
    session,
    axios,
  );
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
  const sameAddress = isSameAddress(order.shippingAddress, billingOrShipping);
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
  // Paid in full or with the warehouse: item, discount and shipping changes
  // go through the paid-order path below, or not at all. Addresses can
  // still change.
  const totalsLocked =
    isLocked || order.status === "paid" || order.status === "awaiting_dispatch";
  // A paid order entered by hand can still change items, discount and
  // shipping: what comes off is kept as the customer's store credit (never
  // paid back), what goes on is owed, and either is asked first.
  const canAddToPaid =
    canUpdate &&
    order.status === "paid" &&
    (order.sourceType === "manual" || order.sourceType === "quote");
  const canChangeTotals = !totalsLocked || canAddToPaid;
  // Delivery, Pickup or In store can still be put right after the sale;
  // only the fee follows canChangeTotals.
  const canEditDelivery = canUpdate && order.status !== "cancelled";
  // An order entered by hand or a till sale can change channel, fulfilled
  // or not: a WhatsApp customer rung up at the till still counts at the
  // till. A website order says where it really happened (the backend
  // refuses those).
  const canEditChannel =
    canUpdate &&
    order.status !== "cancelled" &&
    (!!order.soldAtTill ||
      (!order.checkoutId &&
        order.channel !== "online" &&
        order.channel !== "pos"));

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
        titleAddon={
          <StatusBadge
            status={order.status}
            deliveryStatus={delivery?.status}
          />
        }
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
              order.status === "fulfilled" ? (
                // Ask for a review: the link to send by WhatsApp or text.
                <CopyReviewLinkButton orderId={order.id} />
              ) : order.channel !== "online" && canChangeTotals ? (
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
                    {canChangeTotals && (
                      <>
                        <DropdownMenuItem
                          onSelect={() => setDiscountOpen(true)}
                        >
                          Discount
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => setShippingOpen(true)}
                        >
                          Shipping
                        </DropdownMenuItem>
                      </>
                    )}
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

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {/* Its top edge in the channel's colour, as in the orders list. */}
          <section
            className="overflow-hidden rounded-xl border border-t-[3px] bg-card"
            style={{ borderTopColor: channelColor(order.channel) }}
            data-tour="order-facts"
          >
            <FactList stacked className="grid-cols-2 px-5 py-4 lg:grid-cols-4">
              <Fact icon={ShoppingBag} label="Channel">
                <span className="inline-flex items-center gap-2">
                  <ChannelBadge channel={order.channel} />
                  {canEditChannel && (
                    <EditIconButton
                      label="Edit channel"
                      onClick={() => setChannelOpen(true)}
                    />
                  )}
                </span>
              </Fact>
              <Fact icon={Truck} label="Delivery">
                <span className="inline-flex items-center gap-2">
                  <OrderDeliveryText order={order} empty="Not set" />
                  {canEditDelivery && (
                    <EditIconButton
                      label="Edit delivery"
                      onClick={() => setDeliveryOpen(true)}
                    />
                  )}
                </span>
              </Fact>
              <Fact icon={CalendarDays} label="Created">
                {order.createdAt
                  ? format(new Date(order.createdAt), "d MMM yyyy, h:mm aaa")
                  : "—"}
              </Fact>
              <Fact icon={MapPin} label="Fulfils from">
                <span className="inline-flex items-center gap-2">
                  {order.originLocationName ?? "—"}
                  {canUpdate && canChangeOriginLocation && (
                    <EditIconButton
                      label="Change fulfilment location"
                      onClick={() => setOriginLocationOpen(true)}
                    />
                  )}
                </span>
              </Fact>
            </FactList>

            <OrderItemsCard
              currency={order.currency}
              items={order.items ?? []}
              orderId={order.id}
              isLocked={totalsLocked}
              paid={canUpdate && order.status === "paid"}
              hasCustomer={!!order.customerId}
            />

            <div className="border-t px-5 py-4">
              <div className="space-y-2 sm:ml-auto sm:w-72">
                <MoneyRow label="Subtotal">
                  {money(order.subtotal, order.currency)}
                </MoneyRow>
                <MoneyRow label="Shipping">
                  {money(order.shippingTotal, order.currency)}
                </MoneyRow>
                <MoneyRow label="Tax">
                  {money(order.taxTotal, order.currency)}
                </MoneyRow>
                <MoneyRow label="Discount">
                  {money(order.discountTotal, order.currency)}
                </MoneyRow>
              </div>

              <div className="mt-3 flex items-center justify-between border-t pt-3 sm:ml-auto sm:w-72">
                <span className="text-[15px] font-semibold">Total</span>
                <span className="text-lg font-semibold tabular-nums">
                  {money(order.total, order.currency)}
                </span>
              </div>

              {/* Only shown once something's actually been refunded —
                  order.total itself never changes (see the comment on
                  totalRefundedMinor above), so this is the only place
                  on the page that reflects it. */}
              {totalRefundedMinor > 0 && (
                <>
                  <div className="flex items-center justify-between text-sm text-destructive tabular-nums">
                    <span>Refunded</span>
                    <span>−{money(totalRefunded, order.currency)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Net</span>
                    <span className="text-base font-semibold tabular-nums">
                      {money(
                        Number(order.total ?? 0) - totalRefunded,
                        order.currency,
                      )}
                    </span>
                  </div>
                </>
              )}
            </div>
          </section>

          <OrderGatherCard
            gather={order.gather}
            shipsFrom={order.originLocationName}
          />

          <OrderAuditCard events={order.events ?? []} />
        </div>

        <div className="space-y-6">
          <OrderCustomerContactCard
            customer={order.customer}
            address={billingOrShipping}
            canReadCustomers={canReadCustomers}
            onEdit={
              canUpdate && order.status !== "cancelled"
                ? () => setEditCustomerShippingOpen(true)
                : undefined
            }
          />
          <StockWarning
            insufficientItems={insufficientItems}
            fulfillmentModel={stockCheck.data?.fulfillmentModel}
          />
          <OrderDeliveryPanel order={order} />
          {/* Near the top, not after Payments — an open return
              with a Process button waiting on it is the most actionable
              thing on this page while one exists, not something to
              bury below the fold. */}
          {canRefund && (
            <OrderReturnsCard orderId={order.id} returns={returns} />
          )}
          {/* Points come off what's still to pay, so not once it's paid. */}
          {!totalsLocked && order.customerId && (
            <LoyaltyOrderCard
              orderId={order.id}
              customerId={order.customerId}
              currency={order.currency}
            />
          )}
          {/* Every plan: on Enterprise the payments are the invoice's,
              recorded on the invoice or from this page, and carry the
              order's id. */}
          <OrderPaymentsCard
            orderId={order.id}
            orderTotal={Number(order.total ?? 0)}
            currency={order.currency}
            session={session}
            axios={axios}
            customerId={order.customerId}
          />
          {/* Counter sales don't collect a shipping/billing address on
              the order itself — the customer was right there — but the
              customer picked at the till may still have one on file, so
              OrderCustomerCard renders the same Shipping/Billing
              address grid, sourced from the customer record instead of
              the order. */}
          {order.channel === "pos" ? (
            order.customer && (
              <OrderCustomerCard
                customer={order.customer}
                canUpdate={canUpdate}
              />
            )
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1">
              <OrderAddressCard
                title="Shipping address"
                note={sameAddress ? "Billing address is the same" : undefined}
                address={order.shippingAddress}
                contact={customerContact(order.customer)}
                editable
                onEdit={() => setEditCustomerShippingOpen(true)}
                canUpdate={canUpdate && !isLocked}
              />

              {!sameAddress && (
                <OrderAddressCard
                  title="Billing address"
                  address={billingOrShipping}
                  contact={customerContact(order.customer)}
                  editable
                  onEdit={() => setEditCustomerShippingOpen(true)}
                  canUpdate={canUpdate && !isLocked}
                />
              )}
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
        paid={order.status === "paid"}
        currency={order.currency}
        rows={[]}
      />

      <EditOrderCustomerShippingModal
        open={editCustomerShippingOpen}
        onClose={() => setEditCustomerShippingOpen(false)}
        orderId={order.id}
        storeId={order.storeId ?? null}
        initialCustomerId={order.customerId ?? ""}
        customerOnly={order.channel === "pos" || isLocked}
      />

      <ApplyDiscountSheet
        open={discountOpen}
        onClose={() => setDiscountOpen(false)}
        orderId={order.id}
        subtotal={order.subtotal as string | number}
        currency={order.currency}
        currentDiscount={order.discountTotal}
        hasCustomer={!!order.customerId}
      />

      <EditShippingFeeModal
        open={shippingOpen}
        onClose={() => setShippingOpen(false)}
        orderId={order.id}
        currentShipping={order.shippingTotal}
        currency={order.currency}
        hasCustomer={!!order.customerId}
      />

      {channelOpen && (
        <EditOrderChannelModal
          onClose={() => setChannelOpen(false)}
          order={order}
        />
      )}

      {deliveryOpen && (
        <EditOrderDeliveryModal
          onClose={() => setDeliveryOpen(false)}
          order={order}
          feeLocked={!canChangeTotals}
          hasCustomer={!!order.customerId}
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

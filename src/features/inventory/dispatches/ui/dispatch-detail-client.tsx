"use client";

import Link from "next/link";
import { EDGE } from "@/shared/config/section-edges";
import {
  Ban,
  Banknote,
  CalendarDays,
  Hash,
  Package,
  PackageCheck,
  StickyNote,
  Truck,
  User,
} from "lucide-react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useOrderPermissions } from "@/features/orders/hooks/use-order-permissions";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import { StockWarning } from "@/features/orders/ui/stock-warning";
import { OrderAddressCard } from "@/features/orders/ui/order-address-card";
import { BackButton } from "@/shared/ui/back-button";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { Fact, FactList } from "@/shared/ui/fact-list";
import Loading from "@/shared/ui/loading";
import { LocationRoute } from "@/shared/ui/location-route";
import PageHeader from "@/shared/ui/page-header";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  getDispatchStatusLabel,
  getDispatchStatusVariant,
  statusBar,
} from "@/shared/lib/status-variants";
import {
  useDispatchStockCheck,
  useGetDispatch,
  type DispatchDetail,
} from "../hooks/use-dispatches";
import { ConfirmDispatchControl } from "./confirm-dispatch-control";

const DISPATCHES_HREF = "/inventory/dispatches";

const VIA = {
  pending: { icon: Package, label: "Awaiting dispatch" },
  dispatched: { icon: Truck, label: "Dispatched", active: true },
  cancelled: { icon: Ban, label: "Cancelled" },
} as const;

function formatDate(ts?: string | null) {
  if (!ts) return "—";
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
}

type Address = Record<string, string | undefined> | null;

/** An address with anything on it: in-store orders often carry an empty one. */
function hasAddress(a: Address): a is NonNullable<Address> {
  return !!a && Object.values(a).some((v) => typeof v === "string" && v.trim());
}

/**
 * One dispatch, as a page: whether the origin has the stock (the order
 * page's warning), where it goes, and what to pack. Confirm dispatch
 * sits in the header for whoever can confirm it.
 */
export function DispatchDetailClient({ orderId }: { orderId: string }) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const { permissions, status: authStatus } = useAuthPermissions();
  const { canRead: canReadOrders } = useOrderPermissions(permissions);
  const { money } = useFormatMoney();

  const { data: dispatch, isLoading } = useGetDispatch(orderId, session, axios);
  const stockCheck = useDispatchStockCheck(
    orderId,
    dispatch?.status === "pending",
    session,
    axios,
  );

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!dispatch) {
    return (
      <EmptyState
        icon={<Truck />}
        title="Dispatch not found"
        description="This order may not have a dispatch, or the link is no longer valid."
        primaryAction={{ label: "Back to dispatches", href: DISPATCHES_HREF }}
      />
    );
  }

  const orderHref = `/sales/orders/${dispatch.orderId}`;
  const insufficient =
    stockCheck.data?.items.filter((i) => !i.sufficient) ?? [];
  const address = dispatch.shippingAddress as Address;
  const destination =
    [address?.city, address?.state].filter(Boolean).join(", ") ||
    dispatch.customerName ||
    "Customer";

  return (
    <section className="space-y-6">
      <BackButton href={DISPATCHES_HREF} label="Back to dispatches" />

      <PageHeader
        title={`Dispatch ${dispatch.orderNumber ?? ""}`.trim()}
        titleAddon={
          <Badge variant={getDispatchStatusVariant(dispatch.status)}>
            {getDispatchStatusLabel(dispatch.status)}
          </Badge>
        }
      >
        <div className="flex items-center gap-2">
          {canReadOrders && (
            <Button variant="outline" asChild>
              <Link href={orderHref}>Open order</Link>
            </Button>
          )}
          <ConfirmDispatchControl dispatch={dispatch}>
            {(open, pending) => (
              <Button onClick={open} disabled={pending}>
                <PackageCheck className="size-4" />
                Confirm dispatch
              </Button>
            )}
          </ConfirmDispatchControl>
        </div>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {/* The top row's edges: the dispatch's status, then delivery. */}
          <section
            className={`rounded-lg border border-t-[3px] bg-card ${statusBar(getDispatchStatusVariant(dispatch.status))}`}
          >
            <LocationRoute
              className="px-4 py-4"
              from={{
                label: "From",
                name: dispatch.originLocationName ?? "Unknown",
                type: dispatch.originLocationType,
              }}
              to={{ label: "To", name: destination }}
              via={VIA[dispatch.status] ?? VIA.pending}
            />
            <FactList stacked className="border-t px-4 py-3">
              <Fact icon={Hash} label="Order">
                {canReadOrders ? (
                  <Link href={orderHref} className="hover:underline">
                    {dispatch.orderNumber ?? "Open order"}
                  </Link>
                ) : (
                  (dispatch.orderNumber ?? "—")
                )}
              </Fact>
              <Fact icon={User} label="Customer">
                {dispatch.customerName ? (
                  <CustomerLink customerId={dispatch.customerId}>
                    {dispatch.customerName}
                  </CustomerLink>
                ) : (
                  "—"
                )}
              </Fact>
              <Fact icon={CalendarDays} label="Requested">
                {formatDate(dispatch.createdAt)}
              </Fact>
              {dispatch.dispatchedAt && (
                <Fact icon={Truck} label="Dispatched">
                  {formatDate(dispatch.dispatchedAt)}
                </Fact>
              )}
              {dispatch.total && (
                <Fact icon={Banknote} label="Order total">
                  {money(dispatch.total, dispatch.currency)}
                </Fact>
              )}
              {dispatch.note && (
                <Fact icon={StickyNote} label="Note" wide>
                  <span className="whitespace-pre-wrap">{dispatch.note}</span>
                </Fact>
              )}
            </FactList>
          </section>

          <DispatchItems dispatch={dispatch} money={money} />
        </div>

        {/* As on the order page: the stock warning first, then where
            it's going. */}
        <div className="space-y-6">
          {dispatch.status === "pending" && (
            <StockWarning
              insufficientItems={insufficient}
              fulfillmentModel={stockCheck.data?.fulfillmentModel}
            />
          )}
          <OrderAddressCard
            className={EDGE.delivery}
            title="Shipping address"
            address={hasAddress(address) ? address : null}
            contact={
              dispatch.customerName || dispatch.customerPhone
                ? {
                    firstName: dispatch.customerName ?? undefined,
                    phone: dispatch.customerPhone ?? undefined,
                  }
                : null
            }
          />
        </div>
      </div>
    </section>
  );
}

/** What to pack: each line with its SKU and quantity. */
function DispatchItems({
  dispatch,
  money,
}: {
  dispatch: DispatchDetail;
  money: (value: unknown, currency?: string | null) => string;
}) {
  const items = dispatch.items ?? [];
  const units = items
    .filter((i) => !i.isCustom)
    .reduce((n, i) => n + Number(i.quantity ?? 0), 0);
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h3 className="text-sm font-semibold sm:text-base">
          Items <span className="text-muted-foreground">({items.length})</span>
        </h3>
        <span className="text-sm text-muted-foreground tabular-nums">
          {units} unit{units !== 1 ? "s" : ""}
        </span>
      </div>
      {items.length === 0 ? (
        <div className="p-4 text-sm text-muted-foreground">No items.</div>
      ) : (
        <div className="divide-y">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-4 px-4 py-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-sm font-medium wrap-break-word">
                  {item.productId ? (
                    <Link
                      href={`/products/${item.productId}`}
                      className="hover:underline"
                    >
                      {item.name}
                    </Link>
                  ) : (
                    item.name
                  )}
                  {item.isCustom && (
                    <span className="ml-1.5 rounded border px-1 py-0.5 align-middle text-[10px] font-medium text-muted-foreground">
                      Custom
                    </span>
                  )}
                </div>
                {item.sku && (
                  <div className="text-xs text-muted-foreground">
                    SKU: {item.sku}
                  </div>
                )}
              </div>
              <div className="shrink-0 text-right">
                <div className="text-sm font-semibold tabular-nums">
                  × {item.quantity}
                </div>
                {item.unitPrice && (
                  <div className="text-xs text-muted-foreground tabular-nums">
                    {money(Number(item.unitPrice), dispatch.currency)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { ShoppingCart } from "lucide-react";
import { useMemo, useState } from "react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { DataTable } from "@/shared/ui/data-table";
import { Button } from "@/shared/ui/button";
import { Separator } from "@/shared/ui/separator";
import GenericSheet from "@/shared/ui/generic-sheet";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useOrderPermissions } from "@/features/orders/hooks/use-order-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useFormatMoney } from "@/shared/utils/format-money";
import { format, parseISO, isValid } from "date-fns";
import {
  useGetAbandonedCarts,
  useGetAbandonedCartDetail,
  useSendCartRecovery,
} from "../hooks/use-abandoned-carts";
import { abandonedCartsColumns } from "./abandoned-carts-columns";
import { AbandonedCartsMobileRow } from "./abandoned-carts-mobile-row";
import type { AbandonedCart } from "../types/abandoned-cart.type";
import { EmptyState } from "@/shared/ui/empty-state";

function fmt(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = parseISO(iso);
  return isValid(d) ? format(d, "MMM d, yyyy · HH:mm") : "—";
}

function CartDetailSheetContent({
  cartId,
  session,
  axios,
  canSendRecovery,
}: {
  cartId: string;
  session: any;
  axios: any;
  canSendRecovery: boolean;
}) {
  const { data, isLoading } = useGetAbandonedCartDetail(cartId, session, axios);
  const { mutate: sendRecovery, isPending } = useSendCartRecovery(
    session,
    axios,
  );
  const { money } = useFormatMoney();

  if (isLoading) return <Loading />;
  if (!data) return null;

  const customerName = [data.customerFirstName, data.customerLastName]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="px-4 pb-8 mt-8 space-y-6">
      {/* Customer info */}
      <div className="grid grid-cols-2 text-sm gap-x-6 gap-y-5">
        <div>
          <div className="text-xs text-muted-foreground mb-0.5">Customer</div>
          <div className="font-medium">{customerName || "Guest"}</div>
          {customerName && (
            <div className="text-xs text-muted-foreground">
              {data.customerEmail}
            </div>
          )}
        </div>
        <div>
          <div className="text-xs text-muted-foreground mb-0.5">Store</div>
          <div className="font-medium">{data.storeName ?? "—"}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground mb-0.5">Abandoned</div>
          <div className="font-medium">{fmt(data.abandonedAt)}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground mb-0.5">
            Recovery sent
          </div>
          <div className="font-medium">
            {data.recoverySentAt ? fmt(data.recoverySentAt) : "Not sent"}
          </div>
        </div>
      </div>

      <Separator />

      {/* Items */}
      <div>
        <div className="mb-3 text-xs font-semibold tracking-wide uppercase text-muted-foreground">
          Items
        </div>
        <div className="space-y-4">
          {data.items.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between text-sm"
            >
              <div className="min-w-0 pr-4">
                <div className="font-medium">{item.name}</div>
                {item.sku && (
                  <div className="text-xs text-muted-foreground">
                    {item.sku}
                  </div>
                )}
                <div className="text-xs text-muted-foreground">
                  Qty: {item.quantity} ·{" "}
                  {money(Number(item.unitPrice), data.currency)}{" "}
                  each
                </div>
              </div>
              <div className="font-medium tabular-nums shrink-0">
                {money(Number(item.lineTotal), data.currency)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      {/* Total */}
      <div className="flex justify-between text-sm font-semibold">
        <span>Cart total</span>
        <span className="tabular-nums">
          {money(Number(data.total ?? 0), data.currency)}
        </span>
      </div>

      {/* CTA */}
      {data.customerEmail && canSendRecovery ? (
        <Button
          className="w-full"
          onClick={() => sendRecovery(cartId)}
          isLoading={isPending}
          disabled={isPending}
        >
          {data.recoverySentAt
            ? "Resend recovery email"
            : "Send recovery email"}
        </Button>
      ) : data.customerEmail ? null : (
        <p className="py-1 text-xs text-center text-muted-foreground">
          No customer email — cannot send recovery email for guest carts.
        </p>
      )}
    </div>
  );
}

export default function AbandonedCartsClient() {
  const { session, status: authStatus, permissions } = useAuthPermissions();
  const { canUpdate: canSendRecovery } = useOrderPermissions(permissions);
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { money } = useFormatMoney();
  const columns = useMemo(() => abandonedCartsColumns(money), [money]);
  const [selectedCart, setSelectedCart] = useState<AbandonedCart | null>(null);

  const { data, isLoading } = useGetAbandonedCarts(
    { limit: 200, offset: 0, storeId: activeStoreId },
    session,
    axios,
  );

  if (authStatus === "loading" || isLoading) return <Loading />;

  const carts = data ?? [];

  if (carts.length === 0) {
    return (
      <section className="space-y-6">
        <PageHeader
          title="Abandoned carts"
          description="Customers who added items but didn't complete checkout. Recovery emails send automatically 1 hour after abandonment."
          tooltip="A cart counts as abandoned when a shopper leaves items behind without paying. Open one to see what was left in it."
        />

        <EmptyState
          icon={<ShoppingCart />}
          title="No abandoned carts"
          description="When a customer adds items to their cart and leaves without checking out for over an hour, it'll show up here — and a recovery email goes out automatically."
        />
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title="Abandoned carts"
        description="Customers who added items but didn't complete checkout. Recovery emails send automatically 1 hour after abandonment."
        tooltip="A cart counts as abandoned when a shopper leaves items behind without paying. Open one to see what was left in it."
      />

      <DataTable
        columns={columns}
        data={carts}
        filterKey="search"
        filterPlaceholder="Search by customer or email..."
        showSearch
        mobileRow={AbandonedCartsMobileRow}
        onRowClick={(row: AbandonedCart) => setSelectedCart(row)}
        emptyState={{
          title: "No abandoned carts",
          description: "Carts that go quiet for over 1 hour will appear here.",
        }}
      />

      <GenericSheet
        open={!!selectedCart}
        onOpenChange={(open) => {
          if (!open) setSelectedCart(null);
        }}
        trigger={<span />}
        title={
          selectedCart
            ? [selectedCart.customerFirstName, selectedCart.customerLastName]
                .filter(Boolean)
                .join(" ") ||
              selectedCart.customerEmail ||
              "Guest cart"
            : ""
        }
        description={
          selectedCart?.customerEmail &&
          [selectedCart.customerFirstName, selectedCart.customerLastName].some(
            Boolean,
          )
            ? selectedCart.customerEmail
            : undefined
        }
      >
        {selectedCart && (
          <CartDetailSheetContent
            cartId={selectedCart.id}
            session={session}
            axios={axios}
            canSendRecovery={canSendRecovery}
          />
        )}
      </GenericSheet>
    </section>
  );
}

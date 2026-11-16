"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Mail, MessageCircle } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import { Button } from "@/shared/ui/button";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useOrderPermissions } from "@/features/orders/hooks/use-order-permissions";
import { useCustomerPermissions } from "../hooks/use-customer-permissions";
import { whatsappNumber } from "@/features/pipeline/ui/customer-panel";
import { useAdminCustomerDetail } from "../hooks/use-admin-customers";
import { useCustomerSummary } from "../hooks/use-customer-summary";
import { CustomerDetailsSheet } from "./customer-details-sheet";
import { CustomerAddressesCard } from "./customer-addresses-card";
import {
  CustomerContactCard,
  CustomerMoneyCard,
  CustomerPageTitle,
} from "./customer-identity-card";
import {
  CustomerBillingCard,
  CustomerChannelsCard,
  CustomerNextStepCard,
  CustomerOrdersCard,
  CustomerTopProductsCard,
} from "./customer-summary-cards";
import { BackButton } from "@/shared/ui/back-button";
import { useBackTarget } from "@/shared/lib/back-target";

type Props = {
  customerId: string;
};

/**
 * A customer at a glance, then their ledger. The top row is who they are,
 * what they're worth and, when a deal is open, what to do next; below it
 * their orders, invoices and payments down the left, and their addresses
 * and buying habits on the right, as on the order page. Their details and
 * addresses are edited in sheets.
 *
 * Each part of the summary comes only to a role that can read it (orders,
 * invoices, payments, deals), and its card is left out otherwise.
 */
export default function AdminCustomerDetailClient({ customerId }: Props) {
  const axios = useAxiosAuth();
  const { data: session, status } = useSession();
  const { permissions } = useAuthPermissions();
  const { canCreateManual } = useOrderPermissions(permissions);
  const { canUpdate } = useCustomerPermissions(permissions);
  const router = useRouter();
  const searchParams = useSearchParams();
  // "Edit customer" in a list's customer menu lands here with ?edit=1.
  const [editing, setEditing] = useState(
    () => searchParams.get("edit") === "1",
  );
  const stopEditing = () => {
    setEditing(false);
    if (searchParams.get("edit")) {
      // Keeps any other params, such as the back link's `from`.
      const params = new URLSearchParams(searchParams.toString());
      params.delete("edit");
      const q = params.toString();
      router.replace(`/customers/${customerId}${q ? `?${q}` : ""}`, {
        scroll: false,
      });
    }
  };
  // Honours a `from` param when one page linked here from another —
  // a report, say — and falls back to the customer list otherwise.
  const back = useBackTarget({
    href: "/customers",
    label: "Back to Customers",
  });

  const { data, isLoading, isError, error } = useAdminCustomerDetail(
    customerId,
    session,
    axios,
  );
  const { data: summary } = useCustomerSummary(customerId, session, axios);

  if (isLoading || status === "loading") {
    return <Loading />;
  }

  if (isError || !data) {
    return (
      <div>
        Error loading customer detail: {(error as Error)?.message || "Unknown"}
      </div>
    );
  }

  const customer = data;
  const wa = whatsappNumber(customer.phone);
  const orders = summary?.orders ?? null;
  const deal = summary?.deal ?? null;
  // Orders, invoices or payments to list on the left. While the summary
  // loads, keep the two columns so the page doesn't jump.
  const hasLedger =
    !summary || !!orders || !!summary.invoices || !!summary.payments;

  return (
    <section className="space-y-4">
      <BackButton href={back.href} label={back.label} />

      <CustomerPageTitle customer={customer}>
        {wa && (
          <Button variant="outline" asChild>
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">
              <MessageCircle className="size-4 text-[var(--channel-whatsapp)]" />
              WhatsApp
            </a>
          </Button>
        )}
        {customer.email && (
          <Button variant="outline" asChild>
            <a href={`mailto:${customer.email}`}>
              <Mail className="size-4" />
              Email
            </a>
          </Button>
        )}
        {canCreateManual && (
          <Button asChild>
            <Link href={`/sales/orders/new?customer=${customer.id}`}>
              Create order
            </Link>
          </Button>
        )}
      </CustomerPageTitle>

      {/* The top row: the only cards on the page with a coloured edge. */}
      <div
        className={`grid gap-6 ${deal ? "md:grid-cols-2 xl:grid-cols-3" : "md:grid-cols-2"}`}
      >
        <CustomerContactCard
          customer={customer}
          lastOrderAt={orders?.lastOrderAt}
          onEdit={canUpdate ? () => setEditing(true) : undefined}
        />
        <CustomerMoneyCard customer={customer} summary={summary} />
        {deal && <CustomerNextStepCard deal={deal} />}
      </div>

      {hasLedger ? (
        <div className="grid gap-6 pt-2 lg:grid-cols-[1fr_360px]">
          <div className="min-w-0 space-y-6">
            {orders && (
              <CustomerOrdersCard orders={orders} customerId={customer.id} />
            )}
            {summary && (
              <CustomerBillingCard
                invoices={summary.invoices}
                payments={summary.payments}
              />
            )}
          </div>

          <div className="min-w-0 space-y-6">
            <CustomerAddressesCard customer={customer} />
            {orders && <CustomerChannelsCard channels={orders.channels} />}
            {orders && (
              <CustomerTopProductsCard
                products={orders.topProducts}
                currency={orders.currency}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="max-w-xl pt-2">
          <CustomerAddressesCard customer={customer} />
        </div>
      )}

      {canUpdate && (
        <CustomerDetailsSheet
          customer={customer}
          open={editing}
          onClose={stopEditing}
        />
      )}
    </section>
  );
}

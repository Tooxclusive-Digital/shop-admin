"use client";

import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import Loading from "@/shared/ui/loading";
import { useAdminCustomerDetail } from "../hooks/use-admin-customers";
import { CustomerDetailsCard } from "./customer-details-card";
import { CustomerAddressesCard } from "./customer-addresses-card";
import { CustomerStoreCreditSection } from "../store-credit/customer-store-credit-section";
import { BackButton } from "@/shared/ui/back-button";
import { useBackTarget } from "@/shared/lib/back-target";

type Props = {
  customerId: string;
};

export default function AdminCustomerDetailClient({ customerId }: Props) {
  const axios = useAxiosAuth();
  const { data: session, status } = useSession();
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

  return (
    <section className="space-y-4">
      <BackButton href={back.href} label={back.label} />

      {/* Identity first, then addresses — the layout a merchant already
          knows from their accounting software. Neither section is boxed
          any more, so the gap between them is what separates them. */}
      <CustomerDetailsCard customer={customer} />

      <div className="pt-6">
        <CustomerAddressesCard customer={customer} />
      </div>

      <div className="pt-6">
        <CustomerStoreCreditSection customerId={customer.id} />
      </div>
    </section>
  );
}

"use client";

import { useSession } from "next-auth/react";

import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useServiceAddons } from "@/features/booking/service-addons/hooks/use-service-addons";
import { ServiceAddonForm } from "@/features/booking/service-addons/ui/service-addon-form";

const LIST_HREF = "/bookings/services?tab=addons";

const Page = () => {
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  // Needed for the "requires another add-on" picker, which can only offer
  // add-ons that already exist in this store.
  const { addons, isLoading } = useServiceAddons(session, activeStoreId);

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!activeStoreId) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Select a store"
        description="Choose a store to add a booking add-on."
      />
    );
  }

  return (
    <>
      <BackButton href={LIST_HREF} label="Back to add-ons" />
      <PageHeader
        title="New add-on"
        description="An optional charge guests can select when booking any service, e.g. home service fee, transportation."
        tooltip="Add-ons are offered on every service, and their price is added to the booking. They can ask the guest for extra details, such as an address for home service, or only appear once another add-on is picked."
      />

      <ServiceAddonForm
        addon={null}
        storeId={activeStoreId}
        otherAddons={addons}
      />
    </>
  );
};

export default Page;

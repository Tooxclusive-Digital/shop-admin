"use client";

import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ServiceForm } from "@/features/booking/services/ui/service-form";
import { EmptyState } from "@/shared/ui/empty-state";

const Page = () => {
  const { activeStoreId } = useStoreScope();

  return (
    <>
      <BackButton href="/bookings/services" label="Back to services" />
      <PageHeader
        title="New service"
        description="Services customers can book directly from your storefront."
      />
      {activeStoreId ? (
        <ServiceForm service={null} storeId={activeStoreId} />
      ) : (
        <EmptyState
          illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
          title="Select a store"
          description="Choose a store to add a service."
        />
      )}
    </>
  );
};

export default Page;

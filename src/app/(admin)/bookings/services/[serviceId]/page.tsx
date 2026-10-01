"use client";

import { use } from "react";
import { useSession } from "next-auth/react";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useService } from "@/features/booking/services/hooks/use-services";
import { ServiceForm } from "@/features/booking/services/ui/service-form";

type PageProps = {
  params: Promise<{ serviceId: string }>;
};

const Page = ({ params }: PageProps) => {
  const { serviceId } = use(params);
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  const { service, isLoading } = useService(session, serviceId);

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!activeStoreId || !service) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Service not found"
        description="This service may have been deleted, or you don't have a store selected."
      />
    );
  }

  return (
    <>
      <BackButton href="/bookings/services" label="Back to services" />
      <PageHeader
        title={service.name}
        description="Services customers can book directly from your storefront."
        tooltip="Set the price, duration and any deposit. Time before and after keeps back-to-back bookings apart, and turning off Bookable online shows the service as Enquire Now instead of a live calendar."
      />
      <ServiceForm service={service} storeId={activeStoreId} />
    </>
  );
};

export default Page;

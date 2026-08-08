"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useService } from "@/features/booking/services/hooks/use-services";
import { ServiceForm, SERVICE_FORM_ID } from "@/features/booking/services/ui/service-form";

type PageProps = {
  params: Promise<{ serviceId: string }>;
};

const Page = ({ params }: PageProps) => {
  const { serviceId } = use(params);
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  const { service, isLoading } = useService(session, serviceId);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      <PageHeader
        title={service.name}
        description="Services customers can book directly from your storefront."
      >
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/bookings/services")}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" form={SERVICE_FORM_ID} isLoading={isSubmitting}>
          Save changes
        </Button>
      </PageHeader>
      <ServiceForm
        service={service}
        storeId={activeStoreId}
        onSubmittingChange={setIsSubmitting}
      />
    </>
  );
};

export default Page;

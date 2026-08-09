"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ServiceForm, SERVICE_FORM_ID } from "@/features/booking/services/ui/service-form";
import { EmptyState } from "@/shared/ui/empty-state";

const Page = () => {
  const router = useRouter();
  const { activeStoreId } = useStoreScope();
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <>
      <PageHeader
        title="New service"
        description="Services customers can book directly from your storefront."
      >
        {activeStoreId && (
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/bookings/services")}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" form={SERVICE_FORM_ID} isLoading={isSubmitting}>
              Create service
            </Button>
          </>
        )}
      </PageHeader>
      {activeStoreId ? (
        <ServiceForm
          service={null}
          storeId={activeStoreId}
          onSubmittingChange={setIsSubmitting}
        />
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

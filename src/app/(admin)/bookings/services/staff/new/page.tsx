"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  ResourceForm,
  RESOURCE_FORM_ID,
} from "@/features/booking/resources/ui/resource-form";

const LIST_HREF = "/bookings/services?tab=staff";

const Page = () => {
  const router = useRouter();
  const { activeStoreId } = useStoreScope();
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!activeStoreId) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Select a store"
        description="Choose a store to add a staff member."
      />
    );
  }

  return (
    <>
      <BackButton href={LIST_HREF} label="Back to staff" />
      <PageHeader
        title="New staff member"
        description="Who performs your bookable services."
      >
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(LIST_HREF)}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" form={RESOURCE_FORM_ID} isLoading={isSubmitting}>
          Create staff member
        </Button>
      </PageHeader>

      <ResourceForm
        resource={null}
        storeId={activeStoreId}
        onSubmittingChange={setIsSubmitting}
      />
    </>
  );
};

export default Page;

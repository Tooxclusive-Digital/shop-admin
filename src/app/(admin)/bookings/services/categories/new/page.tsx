"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  ServiceCategoryForm,
  SERVICE_CATEGORY_FORM_ID,
} from "@/features/booking/service-categories/ui/service-category-form";

const LIST_HREF = "/bookings/services?tab=categories";

const Page = () => {
  const router = useRouter();
  const { activeStoreId } = useStoreScope();
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!activeStoreId) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Select a store"
        description="Choose a store to add a service category."
      />
    );
  }

  return (
    <>
      <BackButton href={LIST_HREF} label="Back to categories" />
      <PageHeader
        title="New category"
        description="Groups services on your storefront."
      >
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(LIST_HREF)}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          form={SERVICE_CATEGORY_FORM_ID}
          isLoading={isSubmitting}
        >
          Create category
        </Button>
      </PageHeader>

      <ServiceCategoryForm
        category={null}
        storeId={activeStoreId}
        onSubmittingChange={setIsSubmitting}
      />
    </>
  );
};

export default Page;

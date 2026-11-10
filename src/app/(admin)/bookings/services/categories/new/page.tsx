"use client";

import { Store } from "lucide-react";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ServiceCategoryForm } from "@/features/booking/service-categories/ui/service-category-form";

const LIST_HREF = "/bookings/services?tab=categories";

const Page = () => {
  const { activeStoreId } = useStoreScope();

  if (!activeStoreId) {
    return (
      <EmptyState
        icon={<Store />}
        title="Select a store"
        description="Choose a store to add a service category."
      />
    );
  }

  return (
    <>
      <BackButton href={LIST_HREF} label="Back to categories" />
      <PageHeader title="New category" />

      <ServiceCategoryForm category={null} storeId={activeStoreId} />
    </>
  );
};

export default Page;

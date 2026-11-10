"use client";

import { Store } from "lucide-react";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { DiscountForm } from "@/features/marketing/discounts/ui/discount-form";

const LIST_HREF = "/marketing/discounts";

const Page = () => {
  const { activeStoreId } = useStoreScope();

  if (!activeStoreId) {
    return (
      <EmptyState
        icon={<Store />}
        title="Select a store"
        description="Choose a store to create a discount code."
      />
    );
  }

  return (
    <>
      <BackButton href={LIST_HREF} label="Back to discounts" />
      <PageHeader title="New discount code" />

      <DiscountForm />
    </>
  );
};

export default Page;

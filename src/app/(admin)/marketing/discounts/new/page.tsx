"use client";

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
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Select a store"
        description="Choose a store to create a discount code."
      />
    );
  }

  return (
    <>
      <BackButton href={LIST_HREF} label="Back to discounts" />
      <PageHeader
        title="New discount code"
        description="A code customers enter at checkout for money off."
        tooltip="Start and end dates are optional: leave them empty and the code has no time limit. Total uses caps redemptions across everyone; uses per customer limits each shopper."
      />

      <DiscountForm />
    </>
  );
};

export default Page;

"use client";

import { use, useState } from "react";
import { useSession } from "next-auth/react";

import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useServiceCategories } from "@/features/booking/service-categories/hooks/use-service-categories";
import {
  ServiceCategoryForm,
  SERVICE_CATEGORY_FORM_ID,
} from "@/features/booking/service-categories/ui/service-category-form";

const LIST_HREF = "/bookings/services?tab=categories";

type PageProps = { params: Promise<{ categoryId: string }> };

const Page = ({ params }: PageProps) => {
  const { categoryId } = use(params);
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  const { categories, isLoading } = useServiceCategories(
    session,
    activeStoreId,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (authStatus === "loading" || isLoading) return <Loading />;

  const category = categories.find((c) => c.id === categoryId) ?? null;

  // A stale link, or one deleted in another tab.
  if (!activeStoreId || !category) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Category not found"
        description="It may have been deleted, or you don't have a store selected."
      />
    );
  }

  return (
    <>
      <BackButton href={LIST_HREF} label="Back to categories" />
      <PageHeader
        title={category.name}
        description="Groups services on your storefront."
      >
        <Button
          type="submit"
          form={SERVICE_CATEGORY_FORM_ID}
          isLoading={isSubmitting}
        >
          Save changes
        </Button>
      </PageHeader>

      <ServiceCategoryForm
        category={category}
        storeId={activeStoreId}
        onSubmittingChange={setIsSubmitting}
      />
    </>
  );
};

export default Page;

"use client";

import { use, useState } from "react";
import { useSession } from "next-auth/react";

import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useResource } from "@/features/booking/resources/hooks/use-resources";
import {
  ResourceForm,
  RESOURCE_FORM_ID,
} from "@/features/booking/resources/ui/resource-form";

const LIST_HREF = "/bookings/services?tab=staff";

type PageProps = { params: Promise<{ resourceId: string }> };

const Page = ({ params }: PageProps) => {
  const { resourceId } = use(params);
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  // The list omits serviceIds; this fetches the full record, which is what
  // the form's "services this person performs" picker needs.
  const { resource, isLoading } = useResource(session, resourceId);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (authStatus === "loading" || isLoading) return <Loading />;

  // A stale link, or one deleted in another tab.
  if (!activeStoreId || !resource) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Staff member not found"
        description="They may have been deleted, or you don't have a store selected."
      />
    );
  }

  return (
    <>
      <BackButton href={LIST_HREF} label="Back to staff" />
      <PageHeader
        title={resource.name}
        description="Who performs your bookable services."
      >
        <Button type="submit" form={RESOURCE_FORM_ID} isLoading={isSubmitting}>
          Save changes
        </Button>
      </PageHeader>

      <ResourceForm
        resource={resource}
        storeId={activeStoreId}
        onSubmittingChange={setIsSubmitting}
      />
    </>
  );
};

export default Page;

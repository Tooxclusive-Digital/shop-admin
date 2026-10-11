"use client";

import { Store } from "lucide-react";
import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ResourceForm } from "@/features/booking/resources/ui/resource-form";

const LIST_HREF = "/bookings/services?tab=staff";

const Page = () => {
  const { activeStoreId } = useStoreScope();

  if (!activeStoreId) {
    return (
      <EmptyState
        icon={<Store />}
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
        tooltip="Leave every service unchecked and this person can perform any of them, or tick specific services to limit what they can be booked for. Set their working hours once they're saved."
      />

      <ResourceForm resource={null} storeId={activeStoreId} />
    </>
  );
};

export default Page;

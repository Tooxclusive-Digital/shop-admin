"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useServiceAddons } from "@/features/booking/service-addons/hooks/use-service-addons";
import {
  ServiceAddonForm,
  SERVICE_ADDON_FORM_ID,
} from "@/features/booking/service-addons/ui/service-addon-form";

const LIST_HREF = "/bookings/services?tab=addons";

const Page = () => {
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  // Needed for the "requires another add-on" picker, which can only offer
  // add-ons that already exist in this store.
  const { addons, isLoading } = useServiceAddons(session, activeStoreId);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!activeStoreId) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Select a store"
        description="Choose a store to add a booking add-on."
      />
    );
  }

  return (
    <>
      <BackButton href={LIST_HREF} label="Back to add-ons" />
      <PageHeader
        title="New add-on"
        description="An optional charge guests can select when booking any service, e.g. home service fee, transportation."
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
          form={SERVICE_ADDON_FORM_ID}
          isLoading={isSubmitting}
        >
          Create add-on
        </Button>
      </PageHeader>

      <ServiceAddonForm
        addon={null}
        storeId={activeStoreId}
        otherAddons={addons}
        onSubmittingChange={setIsSubmitting}
      />
    </>
  );
};

export default Page;

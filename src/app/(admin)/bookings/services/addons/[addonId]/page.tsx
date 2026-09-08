"use client";

import { use, useState } from "react";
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

type PageProps = { params: Promise<{ addonId: string }> };

const Page = ({ params }: PageProps) => {
  const { addonId } = use(params);
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  const { addons, isLoading } = useServiceAddons(session, activeStoreId);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (authStatus === "loading" || isLoading) return <Loading />;

  const addon = addons.find((a) => a.id === addonId) ?? null;

  // A stale link, or one deleted in another tab. Said plainly rather than
  // rendering a blank form that would create a second add-on on submit.
  if (!activeStoreId || !addon) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Add-on not found"
        description="This add-on may have been deleted, or you don't have a store selected."
      />
    );
  }

  return (
    <>
      <BackButton href={LIST_HREF} label="Back to add-ons" />
      <PageHeader
        title={addon.name}
        description="An optional charge guests can select when booking any service."
      >
        <Button
          type="submit"
          form={SERVICE_ADDON_FORM_ID}
          isLoading={isSubmitting}
        >
          Save changes
        </Button>
      </PageHeader>

      <ServiceAddonForm
        addon={addon}
        storeId={activeStoreId}
        // An add-on cannot require itself.
        otherAddons={addons.filter((a) => a.id !== addon.id)}
        onSubmittingChange={setIsSubmitting}
      />
    </>
  );
};

export default Page;

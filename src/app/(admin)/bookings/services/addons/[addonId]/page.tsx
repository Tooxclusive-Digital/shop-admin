"use client";

import { use } from "react";
import { useSession } from "next-auth/react";

import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useServiceAddons } from "@/features/booking/service-addons/hooks/use-service-addons";
import { ServiceAddonForm } from "@/features/booking/service-addons/ui/service-addon-form";

const LIST_HREF = "/bookings/services?tab=addons";

type PageProps = { params: Promise<{ addonId: string }> };

const Page = ({ params }: PageProps) => {
  const { addonId } = use(params);
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  const { addons, isLoading } = useServiceAddons(session, activeStoreId);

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
        tooltip="Add-ons are offered on every service, and their price is added to the booking. They can ask the guest for extra details, such as an address for home service, or only appear once another add-on is picked."
      />

      <ServiceAddonForm
        addon={addon}
        storeId={activeStoreId}
        // An add-on cannot require itself.
        otherAddons={addons.filter((a) => a.id !== addon.id)}
      />
    </>
  );
};

export default Page;

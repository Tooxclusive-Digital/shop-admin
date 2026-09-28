"use client";

import PageHeader from "@/shared/ui/page-header";
import { BackButton } from "@/shared/ui/back-button";
import StoreGeneralClient from "./core/ui/store-general-client";

// Domains moved to its own top-level Settings page (see
// settings/domains/page.tsx + domains-settings-client.tsx) — it's reached
// via the global store switcher there, not nested under one store's
// detail tabs, since it's meant to grow beyond a single store's scope
// (domain search/purchase, DNS/SSL status, etc.). Only "General" is left
// here, so the tab strip is gone — this renders it directly.
export default function StoreDetailTabsClient({
  storeId,
}: {
  storeId: string;
}) {
  return (
    <section className="space-y-6">
      <BackButton href="/settings/stores" label="Back to stores" />
      <PageHeader
        title="Store settings"
        description="Manage your online store configuration."
        tooltip="Update store details, branding, and checkout settings."
      />

      <StoreGeneralClient storeId={storeId} />
    </section>
  );
}

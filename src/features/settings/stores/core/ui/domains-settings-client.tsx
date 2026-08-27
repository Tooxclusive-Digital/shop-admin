"use client";

import PageHeader from "@/shared/ui/page-header";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { MdErrorOutline } from "react-icons/md";
import StoreDomainsClient from "./store-domain-client";

/**
 * Top-level Settings entry for domains — same pattern as
 * PaymentMethodsClient: domain rows are store-scoped in the data model
 * (StoreDomain always carries a storeId), but the surface itself is
 * reached via the global store switcher (useStoreScope) rather than a
 * per-store route param, so it can grow into its own section (domain
 * search/purchase, DNS/SSL status, etc.) without being nested under one
 * store's detail tabs.
 */
export default function DomainsSettingsClient() {
  const { activeStoreId } = useStoreScope();

  return (
    <section className="space-y-6">
      <PageHeader
        title="Domains"
        description="Manage the website addresses your stores use."
        tooltip="Set a primary domain and additional domains for the selected store."
      />

      {!activeStoreId ? (
        <div className="p-8">
          <div className="flex items-center gap-2 text-yellow-700">
            <MdErrorOutline size={20} />
            <span className="font-medium">No active store selected</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Select a store to manage its domains.
          </p>
        </div>
      ) : (
        <StoreDomainsClient storeId={activeStoreId} />
      )}
    </section>
  );
}

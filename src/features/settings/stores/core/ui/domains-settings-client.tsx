"use client";

import PageHeader from "@/shared/ui/page-header";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { Globe } from "lucide-react";
import { EmptyState } from "@/shared/ui/empty-state";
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
    <section>
      <PageHeader title="Domains" />

      {!activeStoreId ? (
        <EmptyState
          icon={<Globe />}
          title="Choose a store"
          description="Each store has its own web address. Pick one in the store switcher."
        />
      ) : (
        <StoreDomainsClient storeId={activeStoreId} />
      )}
    </section>
  );
}

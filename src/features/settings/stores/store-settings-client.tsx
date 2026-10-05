"use client";

import { useState } from "react";
import { Store } from "lucide-react";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useStores } from "./core/hooks/use-stores";
import StoreGeneralClient from "./core/ui/store-general-client";
import { CreateStoreDialog } from "./core/ui/create-store-dialog";

// Settings for the store picked in the top-bar switcher, the same pattern
// as Domains (domains-settings-client.tsx). There used to be a list of
// store cards to open first, but nearly every account has one store, so
// that was a click to reach the only page behind it; a second store is
// one switch away.
export default function StoreSettingsClient() {
  const { activeStoreId } = useStoreScope();
  const { stores, isLoading } = useStores();
  const [createOpen, setCreateOpen] = useState(false);

  const noStores = !isLoading && stores.length === 0;

  return (
    <section className="space-y-6">
      <PageHeader
        title="Store settings"
        description="Manage your online store configuration."
        tooltip="Settings for the store selected in the top bar. Switch stores there to edit another."
      >
        {noStores ? null : (
          <Button variant="outline" onClick={() => setCreateOpen(true)}>
            New store
          </Button>
        )}
      </PageHeader>

      {noStores ? (
        <EmptyState
          icon={<Store />}
          title="No stores yet"
          description="Create a store to start selling online."
          primaryAction={{
            label: "Create store",
            onClick: () => setCreateOpen(true),
          }}
        />
      ) : activeStoreId ? (
        <StoreGeneralClient storeId={activeStoreId} />
      ) : (
        <Loading />
      )}

      <CreateStoreDialog open={createOpen} onOpenChange={setCreateOpen} />
    </section>
  );
}

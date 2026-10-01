// features/api-keys/ui/api-keys-client.tsx
"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { Button } from "@/shared/ui/button";
import { useGetApiKeys, useRevokeApiKey } from "../hooks/use-api-keys";
import { CreateApiKeyModal } from "./create-api-key-modal";

import { DataTable } from "@/shared/ui/data-table";
import { ApiKeysMobileRow } from "./api-keys-mobile-row";
import type { ApiKeyRow } from "../types/api-keys.type";
import { apiKeysColumns } from "./api-keys.columns";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useApiKeyPermissions } from "../hooks/use-api-key-permissions";

export default function ApiKeysClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { permissions } = useAuthPermissions();
  const { canCreate, canRevoke } = useApiKeyPermissions(permissions);

  const [createOpen, setCreateOpen] = useState(false);

  const { data: keys, isLoading, error } = useGetApiKeys(session, axios);
  const revoke = useRevokeApiKey(session, axios);

  const rows: ApiKeyRow[] = keys ?? [];
  const cols = useMemo(() => apiKeysColumns(), []);

  if (isLoading) return <Loading />;

  if (error) {
    return (
      <EmptyState
        title="Failed to load API keys"
        description="Your API keys could not be loaded."
        secondaryAction={{
          label: "Retry",
          onClick: () => window.location.reload(),
        }}
      />
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="API Keys"
          description="Create and revoke keys for tenant access."
          tooltip="Keys let outside tools, like a chat assistant, work with your store. Each key only gets the access you tick, and it's shown once when created, so copy it then."
        />
        {canCreate && (
          <Button onClick={() => setCreateOpen(true)}>Create key</Button>
        )}
      </div>

      <CreateApiKeyModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />

      {rows.length === 0 ? (
        <EmptyState
          illustration={{ src: "/illustrations/swinging.svg", alt: "" }}
          title="No API keys yet"
          description="Create an API key to access API endpoints."
          primaryAction={
            canCreate
              ? { label: "Create key", onClick: () => setCreateOpen(true) }
              : undefined
          }
        />
      ) : (
        <DataTable
          columns={cols}
          data={rows}
          filterKey="name"
          filterPlaceholder="Search keys..."
          mobileRow={ApiKeysMobileRow}
          tableMeta={{
            onRevoke: (id: string) => revoke.mutate(id),
            revokePending: revoke.isPending,
            canRevoke,
          }}
        />
      )}
    </section>
  );
}

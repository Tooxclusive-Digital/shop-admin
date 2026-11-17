"use client";

import { isAxiosError } from "axios";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAgentSettings } from "../hooks/use-agent-settings";
import { AgentSettingsForm } from "./agent-settings-form";
import { AgentTryPanel } from "./agent-try-panel";

/**
 * The store's sales agent ("Temi" until renamed): who it is and what it
 * knows on the left, a chat to try it on the right. No customer sees it
 * yet; that comes with the storefront chat.
 */
export function AgentPage() {
  const { activeStoreId } = useStoreScope();
  const storeId = activeStoreId ?? undefined;
  const { data: settings, isPending, error } = useAgentSettings(storeId);

  if (!storeId) {
    return (
      <EmptyState
        title="Choose a store"
        description="Your assistant is set up for each store. Pick one in the store switcher."
      />
    );
  }
  if (isAxiosError(error) && error.response?.status === 403) {
    return (
      <EmptyState
        title="Only owners and managers can set this up"
        description="Ask the store's owner to give you the manager role."
      />
    );
  }
  if (isPending) return <Loading />;

  const name = settings?.name ?? "Temi";

  return (
    <div>
      <PageHeader title={name} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <AgentSettingsForm storeId={storeId} settings={settings ?? null} />
        </div>
        {/* Beside the settings and level with them as the page scrolls,
            so a change can be tried straight after saving it. */}
        <AgentTryPanel
          storeId={storeId}
          settings={settings ?? null}
          className="h-[560px] lg:sticky lg:top-4 lg:col-span-5 lg:h-[calc(100dvh-180px)]"
        />
      </div>
      {/* On phones Try comes after the form, so its message box needs
          room above the pinned Save bar. */}
      <div aria-hidden className="h-16 lg:hidden" />
    </div>
  );
}

"use client";

import PageHeader from "@/shared/ui/page-header";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAgentSettings } from "../hooks/use-agent-settings";
import { AgentSettingsForm } from "./agent-settings-form";

/** Who the agent is: name, persona, tone, voice, greeting. */
export function AgentSettingsPage() {
  const { activeStoreId } = useStoreScope();
  const storeId = activeStoreId as string;
  const { data: settings } = useAgentSettings(storeId);
  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" />
      <AgentSettingsForm storeId={storeId} settings={settings ?? null} />
    </div>
  );
}

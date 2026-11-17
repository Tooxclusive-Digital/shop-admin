"use client";

import { PiChatsCircle } from "react-icons/pi";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAgentSettings } from "../hooks/use-agent-settings";
import { AgentFace } from "./agent-faces";

/**
 * The agent's row in the sidebar: its face as a drawing once it's set up,
 * a chat icon before. Only owners and managers see the row, so only they
 * ask for the settings.
 */
export function AgentNavIcon({ size = 22 }: { size?: number }) {
  const { activeStoreId } = useStoreScope();
  const { data: settings } = useAgentSettings(activeStoreId ?? undefined);
  if (!settings) return <PiChatsCircle size={size} />;
  return (
    <AgentFace
      persona={settings.persona}
      variant="line"
      size={size + 4}
      className="-m-0.5"
    />
  );
}

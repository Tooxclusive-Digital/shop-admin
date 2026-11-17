"use client";

import { PiChatsCircle } from "react-icons/pi";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAgentSettings } from "../hooks/use-agent-settings";
import { AgentFace } from "./agent-faces";

/**
 * The agent's row at the foot of the sidebar: its face in colour once
 * it's set up (Tyler, 2026-11-17), a chat icon before. Only owners and
 * managers see the row, so only they ask for the settings.
 */
export function AgentNavIcon({ size = 22 }: { size?: number }) {
  const { activeStoreId } = useStoreScope();
  const { data: settings } = useAgentSettings(activeStoreId ?? undefined);
  if (!settings) return <PiChatsCircle size={size} />;
  return (
    <AgentFace
      persona={settings.persona}
      size={size + 4}
      // Drawn 4px larger, inside the same box, to look the size of the
      // icons beside it; held at that size where a row sizes its svgs.
      className="-m-0.5 size-6!"
    />
  );
}

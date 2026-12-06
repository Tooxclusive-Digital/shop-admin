"use client";

import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAgentSettings } from "../hooks/use-agent-settings";
import { AgentFace } from "./agent-faces";

/**
 * The agent's icon, on its Settings row and beside the bell: its face in
 * colour, the woman's until the merchant chooses (Tyler, 2026-11-17).
 * Never a chat bubble: that's the icon for Chats. Only owners and
 * managers see either, so only they ask for the settings.
 */
export function AgentNavIcon({ size = 22 }: { size?: number }) {
  const { activeStoreId } = useStoreScope();
  const { data: settings } = useAgentSettings(activeStoreId ?? undefined);
  return (
    <AgentFace
      persona={settings?.persona ?? "woman"}
      size={size}
      // The head sits inside its square with room around it, so it's
      // drawn larger than its box to read as clearly as the icons beside
      // it. A transform, so the row keeps its height.
      className="scale-[1.35]"
    />
  );
}

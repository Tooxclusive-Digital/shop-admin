import type { AgentSettings } from "./types/agent";

export type AgentStatus = "live" | "paused" | "testing";

/**
 * Where the agent stands, from its settings: answering on the website,
 * paused by the "[name] is answering" switch, or only in Try.
 */
export function agentStatus(settings: AgentSettings): AgentStatus {
  if (settings.channels.length > 0 && settings.paused) return "paused";
  return settings.channels.includes("web") ? "live" : "testing";
}

export const AGENT_STATUS_LABELS: Record<AgentStatus, string> = {
  live: "Live on your website",
  paused: "Paused",
  testing: "In testing",
};

import type { AgentSettings } from "./types/agent";

export type AgentStatus = "live" | "paused" | "testing";

/**
 * Where the agent stands, from its settings: answering customers, paused
 * by the "[name] is answering" switch, or only in Try.
 */
export function agentStatus(settings: AgentSettings): AgentStatus {
  if (settings.channels.length > 0 && settings.paused) return "paused";
  return answersOn(settings) ? "live" : "testing";
}

/** Where customers reach it: "your website and Instagram". */
export function answersOn({ channels }: AgentSettings): string {
  return [
    channels.includes("web") ? "your website" : null,
    channels.includes("instagram") ? "Instagram" : null,
  ]
    .filter(Boolean)
    .join(" and ");
}

export function agentStatusLabel(settings: AgentSettings): string {
  const status = agentStatus(settings);
  if (status === "paused") return "Paused";
  return status === "live" ? `Live on ${answersOn(settings)}` : "In testing";
}

/**
 * Where the sales agent's pages live. Neutral on purpose: merchants rename
 * the agent ("Temi" is only the default), so its name never goes in a URL.
 */
export const AGENT_PATH = "/sales-agent";

export const agentPaths = {
  overview: AGENT_PATH,
  train: `${AGENT_PATH}/train`,
  settings: `${AGENT_PATH}/settings`,
} as const;

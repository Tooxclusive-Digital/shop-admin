export type AgentPersona = "woman" | "man" | "assistant";
export type AgentTone = "warm" | "formal";

/** The store's sales agent, as the backend keeps it. */
export type AgentSettings = {
  name: string;
  persona: AgentPersona;
  avatarUrl: string | null;
  tone: AgentTone;
  /** How it talks, in the merchant's words. Empty is none. */
  voice: string;
  /** The merchant's own greeting. Null: the agent writes it. */
  greeting: string | null;
  /** "the team", "my boss", "the owner" or a name. */
  ownerReference: string;
  knowledge: string;
  dailyCreditLimit: number | null;
  updatedAt: string;
};

export type SaveAgentSettings = {
  storeId: string;
  name: string;
  persona: AgentPersona;
  tone: AgentTone;
  voice: string;
  greeting: string | null;
  ownerReference: string;
  knowledge: string;
};

/** A tool the agent called in a Try turn, and what came back. */
export type AgentToolCall = {
  name: string;
  args: Record<string, unknown>;
  result: unknown;
};

export type TryTurn = {
  logId: string;
  reply: string;
  toolCalls: AgentToolCall[];
  handover: { reason: string } | null;
  optOut: boolean;
  answeredBy: "rule" | "model";
};

export type TryMessage =
  | { id: string; role: "customer"; content: string }
  | {
      id: string;
      role: "agent";
      content: string;
      logId?: string;
      toolCalls: AgentToolCall[];
      handover: { reason: string } | null;
      rating?: "good" | "bad";
      isError?: boolean;
    };

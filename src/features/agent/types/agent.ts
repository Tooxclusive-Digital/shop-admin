export type AgentPersona = "woman" | "man" | "assistant";
export type AgentTone = "warm" | "formal";
export type AgentChannel = "web" | "instagram" | "facebook" | "whatsapp";

/** How the agent sells: switches, each with a default on the backend. */
export type AgentSelling = {
  checkoutLinks: boolean;
  payInChat: boolean;
  helpMeChoose: boolean;
  askContact: boolean;
  negotiate: boolean;
  /** The most off the price when negotiating, in percent. */
  negotiateFloorPercent: number;
};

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
  channels: AgentChannel[];
  /** The "[name] is answering" switch, off. */
  paused: boolean;
  selling: AgentSelling;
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
  channels?: AgentChannel[];
  paused?: boolean;
  selling?: AgentSelling;
  /** Left out to keep what's saved (the settings page doesn't edit it). */
  knowledge?: string;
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

/** What the agent has done, for its Overview. */
export type AgentOverview = {
  days: number;
  /** Customers can reach it (the storefront chat). False while testing. */
  live: boolean;
  tried: { messages: number; conversations: number };
  rated: { good: number; bad: number };
  /** Handovers only a person can deal with (complaints, refunds…). */
  handovers: number;
  /** The typical wait for a written reply, in ms. Null before any. */
  replyMs: number | null;
  recentHandovers: Array<{
    id: string;
    reason: string;
    customerMessage: string;
    channel: string;
    createdAt: string;
  }>;
};

/** What the agent can answer from, so the gaps show. */
export type AgentKnows = {
  website: string | null;
  products: number;
  /** Services it can book; null when the store doesn't take bookings. */
  services: number | null;
  deliveryOptions: number;
  pickupPoints: number;
  paymentMethods: string[];
  bankDetails: boolean;
  rules: boolean;
};

/** A question the agent couldn't answer, or answered badly, on Train. */
export type AgentQuestion = {
  question: string;
  asked: number;
  why: "cant_answer" | "bad_reply";
  /** The reply rated bad, for a bad_reply. */
  reply: string | null;
  lastAskedAt: string;
  logIds: string[];
};

export type AgentQuestions = {
  /** All waiting, though at most 20 come back. */
  total: number;
  questions: AgentQuestion[];
};

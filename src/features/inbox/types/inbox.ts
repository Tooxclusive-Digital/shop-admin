import type { AgentPersona } from "@/features/agent/types/agent";

export type InboxTab = "needs" | "agent" | "team" | "all";

/** The store's agent, for its name and face. Null before it's set up. */
export type InboxAgent = { name: string; persona: AgentPersona; live: boolean };

export type InboxConversation = {
  id: string;
  channel: string;
  status: "open" | "closed";
  handledBy: "agent" | "team";
  handoverReason: string | null;
  handoverKind: "cant_answer" | "needs_person" | null;
  unreadCount: number;
  lastMessageAt: string;
  name: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  customerId: string | null;
  lastAuthor: "customer" | "agent" | "staff" | "system" | null;
  lastBody: string | null;
};

export type InboxMessage = {
  id: string;
  direction: "in" | "out" | "event";
  author: "customer" | "agent" | "staff" | "system";
  body: string;
  createdAt: string;
  staffName: string | null;
  /** The tools the agent used for this reply. */
  lookedUp: string[];
};

export type InboxThread = {
  conversation: InboxConversation & {
    contactName: string | null;
    pageUrl: string | null;
    productSlug: string | null;
  };
  customer: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    orders: Array<{
      id: string;
      orderNumber: string;
      status: string;
      total: string;
      currency: string;
      createdAt: string;
    }>;
  } | null;
  messages: InboxMessage[];
};

export type InboxCounts = {
  /** Chats per tab: Needs you, the agent's, the team's, all. */
  needs: number;
  agent: number;
  team: number;
  all: number;
  /** Customer messages the team hasn't seen, in open chats. */
  unread: number;
  agentProfile: InboxAgent | null;
};

import type { AgentPersona } from "@/features/agent/types/agent";

export type InboxTab = "needs" | "agent" | "team" | "all";

/** Where a chat comes from: the store's website, or its Instagram. */
export type InboxChannel = "web" | "instagram";

/** The store's agent, for its name and face. Null before it's set up. */
export type InboxAgent = {
  name: string;
  persona: AgentPersona;
  live: boolean;
  /** Where it answers now. */
  channels?: InboxChannel[];
};

export type InboxConversation = {
  id: string;
  channel: InboxChannel;
  status: "open" | "closed";
  handledBy: "agent" | "team";
  handoverReason: string | null;
  handoverKind: "cant_answer" | "needs_person" | null;
  unreadCount: number;
  lastMessageAt: string;
  name: string | null;
  /** The customer's Instagram name, without the @. */
  contactHandle: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  customerId: string | null;
  lastAuthor: "customer" | "agent" | "staff" | "system" | null;
  lastBody: string | null;
};

/** What came with a message on Instagram, as our own copy. */
export type InboxAttachment = {
  kind:
    | "image"
    | "video"
    | "audio"
    | "file"
    | "share"
    | "story_reply"
    | "story_mention"
    | "view_once"
    | "unsupported"
    | "unsent";
  /** Null while it's being copied, or when Instagram no longer has it. */
  url: string | null;
  contentType: string | null;
  pending: boolean;
};

/** Whether the team can write in the chat now, and until when. */
export type InboxReplyState = {
  open: boolean;
  /** When Instagram's 24 hours end. Null on the website. */
  closesAt: string | null;
  reason: "window" | "disconnected" | null;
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
  attachments: InboxAttachment[];
  /** A reply on Instagram: null for everything else. */
  deliveryStatus: "sending" | "sent" | "failed" | null;
  /** Why it wasn't sent, in words. */
  deliveryError: string | null;
  /** The team's, sent from the Instagram app rather than here. */
  fromApp: boolean;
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
  reply: InboxReplyState;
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
  /** Where the store's chats come from: Instagram once it's ever connected. */
  channels: InboxChannel[];
  agentProfile: InboxAgent | null;
};

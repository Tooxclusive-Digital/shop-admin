/**
 * A change the AI Assistant prepared, shown as a card under its reply.
 * Nothing changes until the merchant presses Confirm on it (backend
 * AssistantActionsService).
 */
export type AssistantActionStatus =
  | "pending"
  | "running"
  | "confirmed"
  | "cancelled"
  | "expired"
  | "failed"
  | "undoing"
  | "undone";

export type AssistantActionCard = {
  id: string;
  kind: "price_change" | "stock_adjustment" | "product_copy" | string;
  title: string;
  status: AssistantActionStatus;
  preview: {
    summary: string;
    rows: { label: string; before: string; after: string; href?: string }[];
    warnings: string[];
  };
  error: string | null;
  expiresAt: string;
  undoUntil: string | null;
};

export type AssistantMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
  logId?: string | null;
  feedback?: "good" | "bad" | null;
  /** An error shown in the conversation, not an answer: no rating, no copy. */
  isError?: boolean;
  /** Changes this reply prepared, each with Confirm. */
  actions?: AssistantActionCard[];
};

export type AssistantStreamEvent = {
  token?: string;
  correctedMessage?: string;
  logId?: string | null;
  /** The chat the turn was saved to (last event, with logId). */
  sessionId?: string | null;
  /** The changes the turn prepared (last event). */
  actions?: AssistantActionCard[];
  error?: string;
};

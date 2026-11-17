export type AssistantMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
  logId?: string | null;
  feedback?: "good" | "bad" | null;
  /** An error shown in the conversation, not an answer: no rating, no copy. */
  isError?: boolean;
};

export type AssistantStreamEvent = {
  token?: string;
  correctedMessage?: string;
  logId?: string | null;
  /** The chat the turn was saved to (last event, with logId). */
  sessionId?: string | null;
  error?: string;
};

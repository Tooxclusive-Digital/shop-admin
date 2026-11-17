"use client";

import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { RailToggle } from "@/features/admin-nav/ui/rail-toggle";

/** Whether the AI Assistant's chats column is showing, per device. */
export const ASSISTANT_CHATS_OPEN_KEY = "assistant:chats-open";

export function useAssistantChatsOpen() {
  return usePersistedState(ASSISTANT_CHATS_OPEN_KEY, true);
}

/**
 * The rail's toggle on the AI Assistant page: the same control as Point
 * of Sale's (RailToggle), here opening and closing the chats column.
 */
export function AssistantChatsToggle() {
  const [open, setOpen] = useAssistantChatsOpen();
  return (
    <RailToggle
      label={open ? "Hide chats" : "Show chats"}
      opens={!open}
      onClick={() => setOpen(!open)}
    />
  );
}

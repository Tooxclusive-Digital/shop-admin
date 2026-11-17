"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

/** Whether the AI Assistant's chats column is showing, per device. */
export const ASSISTANT_CHATS_OPEN_KEY = "assistant:chats-open";

export function useAssistantChatsOpen() {
  return usePersistedState(ASSISTANT_CHATS_OPEN_KEY, true);
}

/**
 * Hides or shows the AI Assistant's chats column: beside its title while
 * it's open, at the top of the conversation while it's closed. The rail's
 * logo button is the sidebar's alone (Tyler, 2026-11-17).
 */
export function AssistantChatsToggle({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  const label = open ? "Hide chats" : "Show chats";
  const Icon = open ? PanelLeftClose : PanelLeftOpen;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onToggle}
          aria-label={label}
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <Icon className="size-[18px]" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Check, Copy, ThumbsDown, ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAssistantMarkdownComponents } from "../hooks/use-assistant-markdown-components";
import type { AssistantMessage } from "../types/types";
import { AssistantMark } from "./assistant-mark";
import { AssistantActionCardView } from "./assistant-action-card";

/**
 * One turn of a conversation, the same on the AI Assistant's page and in
 * its panel beside other pages: the merchant's question on the right, the
 * answer with its mark, then copy and rating. `compact` is the panel's
 * narrower reading size.
 */
export function MessageRow({
  message,
  live,
  markdownComponents,
  onFeedback,
  className,
  compact = false,
}: {
  message: AssistantMessage;
  /** This answer is still arriving. */
  live: boolean;
  markdownComponents: ReturnType<typeof useAssistantMarkdownComponents>;
  onFeedback: (messageId: string, rating: "good" | "bad") => void;
  className?: string;
  compact?: boolean;
}) {
  const text = compact ? "text-[14px]" : "text-[15px]";
  if (message.role === "user") {
    return (
      <div className={cn("flex justify-end", className)}>
        <div
          className={`max-w-[80%] whitespace-pre-wrap break-words rounded-[20px] rounded-br-md bg-muted px-4 py-2.5 ${text} leading-relaxed text-foreground`}
        >
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex gap-3.5", className)}>
      <AssistantMark
        size={compact ? 22 : 26}
        thinking={live}
        className="mt-px"
      />
      <div className="min-w-0 flex-1">
        {message.isError ? (
          <p className={cn(text, "leading-[1.7] text-muted-foreground")}>
            {message.content}
          </p>
        ) : (
          <div
            className={cn("break-words leading-[1.7] text-foreground", text)}
          >
            <ReactMarkdown components={markdownComponents}>
              {message.content}
            </ReactMarkdown>
          </div>
        )}

        {/* Changes the answer prepared, each waiting for Confirm. */}
        {!live &&
          message.actions?.map((card) => (
            <AssistantActionCardView
              key={card.id}
              card={card}
              compact={compact}
            />
          ))}

        {!message.isError && !live && (
          <MessageActions message={message} onFeedback={onFeedback} />
        )}
      </div>
    </div>
  );
}

function MessageActions({
  message,
  onFeedback,
}: {
  message: AssistantMessage;
  onFeedback: (messageId: string, rating: "good" | "bad") => void;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked: nothing to show.
    }
  };

  const button =
    "flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-muted hover:text-foreground";

  return (
    <div className="-ml-1.5 mt-2 flex items-center gap-0.5 text-muted-foreground">
      <button
        type="button"
        aria-label={copied ? "Copied" : "Copy answer"}
        onClick={copy}
        className={button}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      </button>
      {/* Restored turns carry their logId, so they can still be rated. */}
      {message.logId && (
        <>
          <button
            type="button"
            aria-label="Good answer"
            aria-pressed={message.feedback === "good"}
            onClick={() => onFeedback(message.id, "good")}
            className={cn(
              button,
              message.feedback === "good" && "text-primary",
            )}
          >
            <ThumbsUp className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Bad answer"
            aria-pressed={message.feedback === "bad"}
            onClick={() => onFeedback(message.id, "bad")}
            className={cn(
              button,
              message.feedback === "bad" && "text-destructive",
            )}
          >
            <ThumbsDown className="size-4" />
          </button>
        </>
      )}
    </div>
  );
}

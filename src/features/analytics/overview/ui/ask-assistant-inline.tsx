"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { AssistantMark } from "@/features/assistant/ui/assistant-mark";

/**
 * A way into the AI Assistant from Overview: the question typed here opens
 * the assistant's page and is asked there straight away, in the same
 * conversation as everything else, not a separate chat. No suggested
 * questions here: the pills just below already do that job.
 */
export function AskAssistantInline() {
  const [question, setQuestion] = useState("");
  const router = useRouter();

  const submit = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    router.push(`/assistant?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="space-y-4">
      <h3 className="text-center text-lg font-bold text-foreground">
        Ask your AI Assistant
      </h3>
      {/* The same spectrum edge as the assistant's own box (globals.css,
          .assistant-edge), without the glow: Overview has enough going on. */}
      <form
        data-tour="ask-assistant"
        onSubmit={(e) => {
          e.preventDefault();
          submit(question);
        }}
        className="assistant-edge-wrap assistant-edge mx-auto flex w-full max-w-2xl items-center gap-2.5 rounded-full px-4 py-2.5 shadow-sm transition-shadow focus-within:shadow-md"
      >
        <AssistantMark size={20} />
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask anything about your store..."
          className="h-9 flex-1 min-w-0 border-0 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Ask the AI Assistant"
          disabled={!question.trim()}
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors",
            question.trim()
              ? "bg-foreground text-background hover:opacity-90"
              : "bg-muted text-muted-foreground/50",
          )}
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}

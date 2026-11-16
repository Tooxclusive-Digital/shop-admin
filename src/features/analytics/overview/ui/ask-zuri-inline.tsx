"use client";

import { useState } from "react";
import { Sparkles, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useZuriPanel } from "@/features/zuri/context/zuri-panel-provider";

/**
 * A second entry point into Zuri (the same assistant/panel reached via
 * the top nav's sparkle icon) for merchants who get stuck on this page
 * specifically — typing a question here opens the full panel with that
 * question already sent, rather than being its own separate chat. No
 * quick-prompt suggestions here — those already exist as the pills
 * directly below this (formerly labeled "Quick actions"; this section's
 * own label now does that separating job instead).
 */
export function AskZuriInline() {
  const [question, setQuestion] = useState("");
  const { openWithMessage } = useZuriPanel();

  const submit = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    openWithMessage(trimmed);
    setQuestion("");
  };

  return (
    <div className="space-y-4">
      <h3 className="text-center text-lg font-bold text-foreground">
        Ask Zuri
      </h3>
      <form
        data-tour="ask-zuri"
        onSubmit={(e) => {
          e.preventDefault();
          submit(question);
        }}
        className="mx-auto flex w-full max-w-2xl items-center gap-2 rounded-full border bg-card px-4 py-2.5 shadow-sm transition-shadow focus-within:shadow-md"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask anything..."
          className="h-9 flex-1 min-w-0 border-0 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Ask Zuri"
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

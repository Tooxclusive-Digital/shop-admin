"use client";

import { useEffect } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import type { useVoiceInput } from "../hooks/use-voice-input";

type Voice = ReturnType<typeof useVoiceInput>;

/** Placeholder text while speaking, shared by every AI Assistant input. */
export function voicePlaceholder(voice: Voice, otherwise: string) {
  if (voice.state === "recording")
    return "Listening… press stop when you’re done";
  if (voice.state === "transcribing") return "Writing down what you said…";
  return otherwise;
}

/**
 * The mic in an AI Assistant input (workspace/docs/assistant-voice/plan.md):
 * tap to speak, tap again to stop, Escape to discard. A timer runs while it
 * listens. Hidden where the browser can't record.
 */
export function VoiceButton({
  voice,
  size = "md",
}: {
  voice: Voice;
  /** md for the assistant's own inputs, sm for Overview's slimmer box. */
  size?: "md" | "sm";
}) {
  const listening = voice.state === "recording";
  const writing = voice.state === "transcribing";
  const { cancel } = voice;

  // Escape stops recording without keeping it.
  useEffect(() => {
    if (!listening) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listening, cancel]);

  if (!voice.supported) return null;
  return (
    <div className="flex shrink-0 items-center gap-2">
      {listening && (
        <span className="text-xs tabular-nums text-muted-foreground">
          {Math.floor(voice.seconds / 60)}:
          {String(voice.seconds % 60).padStart(2, "0")}
        </span>
      )}
      <button
        type="button"
        aria-label={
          listening ? "Stop and write it down" : "Speak your question"
        }
        title={listening ? "Stop (Esc to discard)" : "Speak"}
        disabled={writing}
        onClick={() => (listening ? voice.stop() : void voice.start())}
        // A ring that grows with your voice: proof the mic hears you.
        style={
          listening
            ? {
                boxShadow: `0 0 0 ${Math.round(2 + voice.level * 8)}px color-mix(in srgb, var(--destructive) 22%, transparent)`,
              }
            : undefined
        }
        className={cn(
          "flex items-center justify-center rounded-full transition-[color,background-color,box-shadow] duration-150",
          size === "md" ? "size-9" : "size-8",
          listening
            ? "bg-destructive text-white hover:bg-destructive/90"
            : "text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-60",
        )}
      >
        {writing ? (
          <Loader2
            className={cn(
              "animate-spin",
              size === "md" ? "size-[18px]" : "size-4",
            )}
          />
        ) : listening ? (
          <Square className="size-3.5 fill-current" />
        ) : (
          <Mic
            className={size === "md" ? "size-[18px]" : "size-4"}
            strokeWidth={2}
          />
        )}
      </button>
    </div>
  );
}

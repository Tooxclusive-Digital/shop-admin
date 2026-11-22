"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { ArrowUp, Loader2, Mic, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { useVoiceInput } from "../hooks/use-voice-input";
import { AssistantMark } from "./assistant-mark";

// Tall enough for a paragraph; past that the box scrolls.
const MAX_HEIGHT = 200;

export type AssistantComposerHandle = { focus: () => void };

/**
 * Where the question is typed: one slim row with the mark at the start
 * and Send at the end, growing as the question does. Enter sends,
 * Shift+Enter starts a new line.
 */
export const AssistantComposer = forwardRef<
  AssistantComposerHandle,
  {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    /** An answer is on its way: typing stays open, sending waits. */
    busy?: boolean;
    autoFocus?: boolean;
    className?: string;
    /** Defaults to asking the AI Assistant. */
    placeholder?: string;
    /** What sits at the start of the row. Defaults to the AI mark. */
    leading?: React.ReactNode;
    /** The store a spoken question is for: shows the mic when set. */
    voiceStoreId?: string;
  }
>(function AssistantComposer(
  {
    value,
    onChange,
    onSubmit,
    busy = false,
    autoFocus,
    className,
    placeholder = "Ask your AI Assistant...",
    leading,
    voiceStoreId,
  },
  ref,
) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // The latest text, for what's said to land after it.
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  // What was said lands after anything already typed, to check and send.
  const voice = useVoiceInput({
    storeId: voiceStoreId,
    onText: (text) => {
      const typed = valueRef.current.trimEnd();
      onChange(typed ? `${typed} ${text}` : text);
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      });
    },
  });
  const listening = voice.state === "recording";
  const writing = voice.state === "transcribing";

  // Escape stops recording without keeping it.
  useEffect(() => {
    if (!listening) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") voice.cancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listening, voice]);

  useImperativeHandle(ref, () => ({
    focus: () => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    },
  }));

  // Grow with the text, up to MAX_HEIGHT.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
  }, [value]);

  const canSend = Boolean(value.trim()) && !busy;

  return (
    // The edge and its glow are a spectrum from the brand blue
    // (globals.css, .assistant-edge); they turn while an answer is on
    // its way.
    <div
      data-busy={busy}
      className={cn("assistant-edge-wrap relative", className)}
    >
      <div
        aria-hidden
        className="assistant-edge-glow pointer-events-none absolute inset-x-6 -bottom-2 top-2 rounded-[28px]"
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canSend) onSubmit();
        }}
        className="assistant-edge relative flex items-end gap-3 rounded-[24px] py-2 pl-5 pr-2 shadow-[0_1px_2px_rgba(16,24,40,0.05)]"
      >
        {/* Level with the first line however tall the text grows. */}
        {leading ?? <AssistantMark size={20} className="mt-2 self-start" />}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            // Not while an input method is still composing a word.
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              if (canSend) onSubmit();
            }
          }}
          rows={1}
          autoFocus={autoFocus}
          placeholder={
            listening
              ? "Listening… press stop when you’re done"
              : writing
                ? "Writing down what you said…"
                : placeholder
          }
          aria-label={placeholder.replace(/\.+$/, "")}
          className="min-h-9 flex-1 resize-none bg-transparent py-1.5 text-base leading-6 text-foreground placeholder:text-muted-foreground focus:outline-none"
          style={{ maxHeight: MAX_HEIGHT }}
        />
        {voice.supported && (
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
              className={cn(
                "flex size-9 items-center justify-center rounded-full transition-colors duration-150",
                listening
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-60",
              )}
            >
              {writing ? (
                <Loader2 className="size-[18px] animate-spin" />
              ) : listening ? (
                <Square className="size-3.5 fill-current" />
              ) : (
                <Mic className="size-[18px]" strokeWidth={2} />
              )}
            </button>
          </div>
        )}
        <button
          type="submit"
          aria-label="Send"
          disabled={!canSend}
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full transition-colors duration-150",
            canSend
              ? "bg-primary text-primary-foreground hover:bg-primary-hover"
              : "bg-muted text-muted-foreground/60",
          )}
        >
          <ArrowUp className="size-[18px]" strokeWidth={2.25} />
        </button>
      </form>
    </div>
  );
});

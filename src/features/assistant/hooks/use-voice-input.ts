"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

/** A minute of speech is plenty for a command; it stops itself after. */
const MAX_MS = 60_000;
// Small files: speech needs little, and the clip goes up as one request.
const BITS_PER_SECOND = 32_000;
// What each browser records: Chrome and Edge webm, Safari mp4, Firefox ogg.
const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];

export type VoiceState = "idle" | "recording" | "transcribing";

const canRecord = () =>
  typeof window !== "undefined" &&
  typeof MediaRecorder !== "undefined" &&
  !!navigator.mediaDevices?.getUserMedia;

/**
 * Speaking to the AI Assistant (workspace/docs/assistant-voice/plan.md):
 * record in the browser, turn it into text on the backend, and hand the
 * text back for the merchant to check and send. Nothing is sent by itself,
 * and the audio isn't kept.
 */
export function useVoiceInput({
  storeId,
  onText,
}: {
  storeId: string | undefined;
  onText: (text: string) => void;
}) {
  const axios = useAxiosAuth();
  const [state, setState] = useState<VoiceState>("idle");
  const [seconds, setSeconds] = useState(0);
  // Known only in the browser, so it's read after the first render.
  const [supported, setSupported] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const cancelled = useRef(false);
  const timers = useRef<number[]>([]);
  const onTextRef = useRef(onText);
  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);

  useEffect(() => setSupported(canRecord()), []);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const transcribe = useCallback(
    async (clip: Blob) => {
      if (!storeId) return;
      setState("transcribing");
      try {
        const form = new FormData();
        const ext = clip.type.includes("mp4")
          ? "mp4"
          : clip.type.includes("ogg")
            ? "ogg"
            : "webm";
        form.append("audio", clip, `command.${ext}`);
        const res = await axios.post("/api/admin/assistant/transcribe", form, {
          params: { storeId },
          headers: { "Content-Type": "multipart/form-data" },
        });
        const text = String((res.data?.data ?? res.data)?.text ?? "").trim();
        if (text) onTextRef.current(text);
        else toast.error("Didn’t catch that. Try again, a little closer.");
      } catch (err) {
        const message = (err as { response?: { data?: { message?: unknown } } })
          ?.response?.data?.message;
        toast.error(
          typeof message === "string"
            ? message
            : "Couldn’t turn that into text. Try again.",
        );
      } finally {
        setState("idle");
      }
    },
    [axios, storeId],
  );

  const stop = useCallback(() => {
    clearTimers();
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  /** Stop without keeping what was said (Escape). */
  const cancel = useCallback(() => {
    cancelled.current = true;
    stop();
  }, [stop]);

  const start = useCallback(async () => {
    if (!storeId || state !== "idle") return;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = (err as { name?: string })?.name;
      toast.error(
        name === "NotFoundError"
          ? "No microphone found. Plug one in, or type instead."
          : "Allow the microphone for this site in your browser, then try again.",
      );
      return;
    }
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      audioBitsPerSecond: BITS_PER_SECOND,
    });
    chunks.current = [];
    cancelled.current = false;
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.current.push(e.data);
    };
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      recorder.current = null;
      const clip = new Blob(chunks.current, {
        type: rec.mimeType || mimeType || "audio/webm",
      });
      if (cancelled.current || !clip.size) {
        setState("idle");
        return;
      }
      void transcribe(clip);
    };
    recorder.current = rec;
    rec.start();
    setSeconds(0);
    setState("recording");
    const began = Date.now();
    const tick = () => {
      setSeconds(Math.floor((Date.now() - began) / 1000));
      timers.current.push(window.setTimeout(tick, 1000));
    };
    timers.current.push(window.setTimeout(tick, 1000));
    timers.current.push(window.setTimeout(stop, MAX_MS));
  }, [state, stop, storeId, transcribe]);

  // Leaving the page while recording lets go of the microphone.
  useEffect(
    () => () => {
      cancelled.current = true;
      clearTimers();
      if (recorder.current?.state === "recording") recorder.current.stop();
    },
    [],
  );

  return {
    supported: supported && !!storeId,
    state,
    seconds,
    start,
    stop,
    cancel,
  };
}

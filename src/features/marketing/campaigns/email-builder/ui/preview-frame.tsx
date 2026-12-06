"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The email exactly as inboxes get it, from the backend's renderer.
 * Sandboxed with no scripts; links open in a new tab.
 */
export function PreviewFrame({
  html,
  mobile,
  isLoading,
  error,
  missingProducts = 0,
  className,
}: {
  html: string | undefined;
  mobile: boolean;
  isLoading: boolean;
  error?: string | null;
  missingProducts?: number;
  className?: string;
}) {
  const [height, setHeight] = useState(800);
  const watcher = useRef<ResizeObserver | null>(null);
  useEffect(() => () => watcher.current?.disconnect(), []);

  // The frame is as tall as the email, so only the page scrolls. Measured
  // again as pictures load and the email reflows.
  const fit = (frame: HTMLIFrameElement) => {
    const d = frame.contentDocument;
    if (!d?.body) return;
    d.documentElement.style.overflow = "hidden";
    const measure = () => {
      frame.style.height = "0px";
      // The frame's own border counts in its height.
      const border = frame.offsetHeight - frame.clientHeight;
      const h = d.documentElement.scrollHeight + border;
      frame.style.height = `${h}px`;
      setHeight(h);
    };
    measure();
    watcher.current?.disconnect();
    watcher.current = new ResizeObserver(() => {
      // The body is as tall as the email, whatever the frame's height,
      // so this catches it growing and shrinking.
      const h = d.body.scrollHeight;
      if (Math.abs(h - frame.clientHeight) > 1) measure();
    });
    watcher.current.observe(d.body);
    d.querySelectorAll("img").forEach((img) => {
      if (!img.complete) img.addEventListener("load", measure, { once: true });
    });
  };

  const doc = html
    ? html.replace(/<head([^>]*)>/i, `<head$1><base target="_blank">`)
    : "";

  return (
    <div className={cn("space-y-3", className)}>
      {missingProducts > 0 && (
        <p className="mx-auto flex max-w-[600px] items-start gap-2 rounded-md bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          {missingProducts === 1
            ? "One product is hidden or no longer on sale, so it's left out."
            : `${missingProducts} products are hidden or no longer on sale, so they're left out.`}
        </p>
      )}
      {error ? (
        <p className="mx-auto max-w-[600px] rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      ) : !html ? (
        <div
          className="mx-auto animate-pulse rounded-md bg-muted"
          style={{ width: mobile ? 375 : 640, maxWidth: "100%", height: 600 }}
        />
      ) : (
        <iframe
          title="Email preview"
          // Same origin only so the frame's height can be read; no scripts run.
          sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          srcDoc={doc}
          scrolling="no"
          onLoad={(e) => fit(e.currentTarget)}
          className={cn(
            "mx-auto block rounded-md border bg-white transition-opacity",
            isLoading && "opacity-60",
          )}
          style={{ width: mobile ? 375 : 640, maxWidth: "100%", height }}
        />
      )}
    </div>
  );
}

"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { cn } from "@/lib/utils";
import { fetchDraftPreviewToken } from "../../core/config/api";
import { useAutosaveDraft } from "../context/autosave-context";
import { useLiveStoreUrl } from "../hooks/use-live-store-url";
import type { PreviewBreakpoint } from "../types/customiser.type";

const FROM_ADMIN = "salescenta-admin";
const FROM_SHOP = "salescenta-shop";

/** Tokens last half an hour; the shop gets a new one before that. */
const TOKEN_MS = 25 * 60_000;
/** A page that has loaded and still says nothing can't be picked from. */
const QUIET_MS = 6_000;
const GIVE_UP_MS = 30_000;

/** The shop is drawn at a real screen's width and scaled to fit. */
const WIDTH: Record<PreviewBreakpoint, number> = {
  desktop: 1280,
  tablet: 820,
  mobile: 390,
};

export type ShopMessage = { type: string; [key: string]: unknown };
export type ShopHandle = { send: (message: ShopMessage) => void };

/**
 * The merchant's own shop, showing what they have saved but not published.
 * Clicking a part says which one. When the shop can't be opened here, the
 * drawing of it stands in: `fallback`.
 */
export function ShopFrame({
  storeId,
  path,
  part,
  scroll,
  names,
  colours,
  breakpoint,
  onPick,
  tip,
  handle,
  fallback,
}: {
  storeId: string;
  /** Undefined while it is being found out, null when the shop has no such
   *  page to show yet. */
  path: string | null | undefined;
  /** The part to outline, and whether to bring it into view. */
  part: string | null;
  scroll: boolean;
  names: Record<string, string>;
  /** Colours chosen but perhaps not saved yet. */
  colours: Record<string, string> | null;
  breakpoint: PreviewBreakpoint;
  onPick: (part: string) => void;
  /** Says that the shop can be clicked. */
  tip: boolean;
  handle: React.RefObject<ShopHandle | null>;
  fallback: React.ReactNode;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { lastSavedAt } = useAutosaveDraft();
  const { url, isLoading: findingUrl } = useLiveStoreUrl(storeId);
  const token = useQuery({
    queryKey: ["storefront-config", "customiser-token", storeId],
    enabled: !!session?.backendTokens?.accessToken && !!url,
    queryFn: () => fetchDraftPreviewToken(axios, storeId),
    staleTime: TOKEN_MS,
    refetchInterval: TOKEN_MS,
    // Coming back to the tab renews one that has run out, and no other.
    refetchOnWindowFocus: true,
    gcTime: 0,
  });

  const src =
    url && path && token.data
      ? `${url}${path}?preview_token=${encodeURIComponent(token.data.token)}&edit=1`
      : null;
  const origin = url ? new URL(url).origin : null;

  const frame = React.useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = React.useState<string | null>(null);
  const [failed, setFailed] = React.useState<string | null>(null);
  const [loaded, setLoaded] = React.useState<string | null>(null);
  const isReady = !!src && ready === src;

  const send = React.useCallback(
    (message: ShopMessage) => {
      if (origin)
        frame.current?.contentWindow?.postMessage(
          { source: FROM_ADMIN, ...message },
          origin,
        );
    },
    [origin],
  );
  React.useImperativeHandle(handle, () => ({ send }), [send]);

  const onPickRef = React.useRef(onPick);
  React.useEffect(() => {
    onPickRef.current = onPick;
  });

  React.useEffect(() => {
    if (!src || !origin) return;
    const onMessage = (event: MessageEvent) => {
      if (
        event.origin !== origin ||
        event.source !== frame.current?.contentWindow ||
        event.data?.source !== FROM_SHOP
      )
        return;
      if (event.data.type === "ready") {
        setReady(src);
        setFailed(null);
      }
      if (event.data.type === "picked" && typeof event.data.part === "string")
        onPickRef.current(event.data.part);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [src, origin]);

  // Says hello until the shop answers, or it is clear that it won't.
  React.useEffect(() => {
    if (!src || isReady) return;
    const hello = setInterval(() => send({ type: "hello" }), 300);
    const quit = setTimeout(
      () => setFailed(src),
      loaded === src ? QUIET_MS : GIVE_UP_MS,
    );
    return () => {
      clearInterval(hello);
      clearTimeout(quit);
    };
  }, [src, isReady, loaded, send]);

  React.useEffect(() => {
    if (isReady) send({ type: "names", names });
  }, [isReady, names, send]);

  React.useEffect(() => {
    if (isReady) send({ type: "show", part, scroll });
  }, [isReady, part, scroll, send]);

  React.useEffect(() => {
    if (isReady && colours) send({ type: "colours", colours });
  }, [isReady, colours, send]);

  React.useEffect(() => {
    if (isReady && lastSavedAt) send({ type: "refresh" });
    // Only a save calls for it: a page that has just loaded is up to date.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastSavedAt]);

  // The space there is, to scale the shop into.
  const [box, setBox] = React.useState({ width: 0, height: 0 });
  const measure = React.useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const seen = new ResizeObserver(([entry]) =>
      setBox({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const noShop =
    path === null ||
    (!findingUrl && !url) ||
    token.isError ||
    (!!src && failed === src);
  if (noShop)
    return (
      <div className="flex h-full flex-col">
        <p className="px-4 py-2.5 text-center text-sm text-muted-foreground">
          This is a drawing of your shop. Your changes still save.
        </p>
        <div className="min-h-0 flex-1 overflow-auto">{fallback}</div>
      </div>
    );

  const width = WIDTH[breakpoint];
  // A phone has its own width already.
  const natural = breakpoint === "mobile" ? Math.min(width, box.width) : width;
  const scale = box.width ? Math.min(1, box.width / natural) : 1;

  return (
    <div className="flex h-full flex-col px-3 pb-3 md:px-5 md:pb-5">
      {tip ? (
        <p className="py-2 text-center text-sm text-muted-foreground md:py-2.5">
          <span className="hidden md:inline">Click</span>
          <span className="md:hidden">Tap</span> any part of your shop to change
          it
        </p>
      ) : (
        <div className="h-3 shrink-0 md:h-5" />
      )}
      <div ref={measure} className="relative min-h-0 flex-1 overflow-hidden">
        {src && box.width ? (
          <div
            className="mx-auto h-full overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-border"
            style={{ width: natural * scale }}
          >
            <iframe
              key={src}
              ref={frame}
              src={src}
              title="Your shop"
              onLoad={() => setLoaded(src)}
              className={cn(
                "block origin-top-left border-0 transition-opacity duration-300",
                isReady ? "opacity-100" : "opacity-0",
              )}
              style={{
                width: natural,
                height: box.height / scale,
                transform: `scale(${scale})`,
              }}
            />
          </div>
        ) : null}
        {isReady ? null : (
          <div className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">
            Opening your shop…
          </div>
        )}
      </div>
    </div>
  );
}

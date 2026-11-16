"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { IS_DEMO, SIGNUP_URL } from "../../is-demo";
import { DEMO_TOURS, DEMO_TOUR_EVENT, type TourMode } from "../tours";
import {
  fillCaption,
  type TourDefinition,
  type TourRecords,
} from "../tour-types";
import { DemoTourStartCard } from "./demo-tour-start-card";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Waits for an element to be on screen: a page loading, a dialog opening. */
async function waitFor(
  selector: string,
  isCancelled: () => boolean,
  timeoutMs = 12_000,
): Promise<HTMLElement | null> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (isCancelled()) return null;
    const el = document.querySelector<HTMLElement>(selector);
    if (el && el.getClientRects().length > 0) return el;
    await sleep(150);
  }
  return null;
}

/** How long a caption stays up when playing: long enough to read once. */
function dwellFor(title: string, body: string) {
  return Math.min(14_000, Math.max(6_000, 4_000 + 60 * (title + body).length));
}

/** Closes the dialog a step opened. Never its submit button: tours save nothing. */
function closeDialog() {
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
}

type Run = { tour: TourDefinition; records: TourRecords; index: number };

/**
 * The demo's guided tours (docs/demo/tours.md), like AltarDesk's: "Play it
 * for me" moves through the real pages by itself, rings what it's about to
 * use and does the clicks, with a caption card in the corner. A click
 * anywhere takes over, turning it into Back and Next. Only in the demo.
 */
export function DemoTourPlayer() {
  if (!IS_DEMO) return null;
  return <TourPlayer />;
}

function TourPlayer() {
  const router = useRouter();
  const pathname = usePathname();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const [run, setRun] = useState<Run | null>(null);
  const [mode, setMode] = useState<TourMode>("play");
  const [finding, setFinding] = useState(false);
  const [result, setResult] = useState<TourDefinition | null>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [stepReady, setStepReady] = useState(false);
  // The step whose caption is up: it changes only once that step's page has
  // loaded and its target is ringed, so a slow page never shows the words
  // for something that isn't there yet.
  const [shown, setShown] = useState<number | null>(null);
  const [offer, setOffer] = useState<string | null>(null);
  const [cardDismissed, setCardDismissed] = usePersistedState(
    "demo:tour-card-dismissed",
    false,
  );

  const cardRef = useRef<HTMLElement>(null);
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  });

  const start = useCallback(
    async (id: string, startMode: TourMode) => {
      const tour = DEMO_TOURS.find((t) => t.id === id);
      if (!tour || !activeStoreId) return;
      setOffer(null);
      setCardDismissed(true);
      setFinding(true);
      try {
        const records = await tour.find(axios, activeStoreId);
        setResult(null);
        setMode(startMode);
        setStepReady(false);
        setTarget(null);
        setShown(null);
        setRun({ tour, records, index: 0 });
      } catch {
        toast.error("The tour couldn't start. Try again in a moment.");
      } finally {
        setFinding(false);
      }
    },
    [axios, activeStoreId, setCardDismissed],
  );

  const end = useCallback(() => {
    setRun(null);
    setTarget(null);
    setShown(null);
    setStepReady(false);
  }, []);

  // Back skips a step with nothing to show the same way it came.
  const direction = useRef(1);
  const go = useCallback((delta: number) => {
    const r = runRef.current;
    if (!r) return;
    direction.current = delta < 0 ? -1 : 1;
    setStepReady(false);
    const index = r.index + delta;
    if (index >= r.tour.steps.length) {
      setRun(null);
      setTarget(null);
      setShown(null);
      setResult(r.tour);
      return;
    }
    setRun({ ...r, index: Math.max(0, index) });
  }, []);

  // The start card and the demo bar's menu start tours by event.
  useEffect(() => {
    const onStart = (e: Event) => {
      const { id, mode: m } = (e as CustomEvent<{ id: string; mode: TourMode }>)
        .detail;
      void start(id, m);
    };
    window.addEventListener(DEMO_TOUR_EVENT, onStart);
    return () => window.removeEventListener(DEMO_TOUR_EVENT, onStart);
  }, [start]);

  // A tour link, `?tour=whatsapp`: offers that tour. `&play=1` plays it
  // and `&guided=1` steps through it (how the real admin's tours arrive).
  const linkHandled = useRef(false);
  useEffect(() => {
    if (linkHandled.current || !activeStoreId) return;
    linkHandled.current = true;
    const params = new URLSearchParams(window.location.search);
    const id = params.get("tour");
    if (!id || !DEMO_TOURS.some((t) => t.id === id)) return;
    const mode: TourMode | null =
      params.get("play") === "1"
        ? "play"
        : params.get("guided") === "1"
          ? "guided"
          : null;
    // Off the address, so a reload doesn't start it again.
    params.delete("tour");
    params.delete("play");
    params.delete("guided");
    const rest = params.toString();
    window.history.replaceState(
      null,
      "",
      window.location.pathname + (rest ? `?${rest}` : ""),
    );
    void sleep(0).then(() => (mode ? start(id, mode) : setOffer(id)));
  }, [activeStoreId, start]);

  // Each step: go to its page, wait for it, ring it, do its actions.
  useEffect(() => {
    if (!run) return;
    const step = run.tour.steps[run.index];
    let cancelled = false;
    const isCancelled = () => cancelled;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const focus = (el: HTMLElement) => {
      el.scrollIntoView({
        block: "center",
        behavior: reduceMotion ? "auto" : "smooth",
      });
      setTarget(el);
    };

    void (async () => {
      await sleep(0);
      const route = step.route(run.records);
      if (!route) return go(direction.current);
      if (window.location.pathname !== route) {
        router.push(route);
        // Two order pages share their markup: wait for the new address
        // before looking, or the ring lands on the page being left.
        const leftAt = Date.now();
        while (
          window.location.pathname !== route &&
          Date.now() - leftAt < 10_000
        ) {
          if (cancelled) return;
          await sleep(100);
        }
      }
      const el = await waitFor(step.target, isCancelled);
      if (cancelled) return;
      if (!el) return go(direction.current);
      focus(el);
      setShown(run.index);
      for (const action of step.actions ?? []) {
        if (cancelled) return;
        if (action.kind === "pause") {
          await sleep(action.ms);
          continue;
        }
        const next = await waitFor(action.target, isCancelled, 6_000);
        if (cancelled || !next) break;
        if (action.kind === "click") next.click();
        else focus(next);
      }
      if (!cancelled) setStepReady(true);
    })();

    return () => {
      cancelled = true;
      if (step.closeDialog) closeDialog();
    };
  }, [run, router, go]);

  // Playing: move on once the caption has been up long enough to read.
  useEffect(() => {
    if (!run || !stepReady || mode !== "play") return;
    const step = run.tour.steps[run.index];
    const timer = window.setTimeout(
      () => go(1),
      dwellFor(
        fillCaption(step.title, run.records),
        fillCaption(step.body, run.records),
      ),
    );
    return () => window.clearTimeout(timer);
  }, [run, stepReady, mode, go]);

  // Playing: a click anywhere but the caption card takes over.
  useEffect(() => {
    if (!run || mode !== "play") return;
    const onDown = (e: PointerEvent) => {
      if (cardRef.current?.contains(e.target as Node)) return;
      setMode("guided");
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [run, mode]);

  // Escape ends the tour, unless it's closing a dialog.
  useEffect(() => {
    if (!run) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        e.isTrusted &&
        !document.querySelector('[role="dialog"]')
      ) {
        end();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [run, end]);

  // The ring follows its element as the page scrolls and settles.
  useEffect(() => {
    if (!target) return;
    let frame = 0;
    let last = "";
    const tick = () => {
      if (target.isConnected) {
        const r = target.getBoundingClientRect();
        const key = `${r.top}|${r.left}|${r.width}|${r.height}`;
        if (key !== last) {
          last = key;
          setRect(r);
        }
      } else if (last !== "gone") {
        // Its page has gone: no ring until the next step finds its own.
        last = "gone";
        setRect(null);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  const step = run && shown !== null ? run.tour.steps[shown] : null;
  const loading = !!run && shown !== run.index;
  const isLast = !!run && run.index === run.tour.steps.length - 1;

  const offered =
    pathname === "/dashboard" && !run && !result && !finding
      ? (DEMO_TOURS.find((t) => t.id === offer) ??
        (cardDismissed ? null : DEMO_TOURS[0]))
      : null;

  return (
    <>
      {run && step && target?.isConnected && rect && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-[80] rounded-lg transition-all duration-300 motion-reduce:transition-none"
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: rect.height + 12,
            boxShadow:
              "0 0 0 3px var(--primary), 0 0 0 9px color-mix(in srgb, var(--primary) 18%, transparent)",
          }}
        />
      )}

      {run && step && (
        <section
          ref={cardRef}
          aria-label={`${run.tour.title} tour`}
          aria-live="polite"
          aria-busy={loading}
          className="pointer-events-auto fixed right-4 bottom-20 z-[90] w-[min(360px,calc(100vw-2rem))] rounded-xl border bg-card p-4 shadow-xl md:bottom-4"
        >
          <div
            className={
              loading
                ? "opacity-50 transition-opacity duration-200 motion-reduce:transition-none"
                : "transition-opacity duration-200 motion-reduce:transition-none"
            }
          >
            <p className="text-xs font-semibold tracking-wide text-primary uppercase">
              {(shown ?? 0) + 1} of {run.tour.steps.length}
            </p>
            <h2 className="mt-1 text-base font-semibold text-foreground">
              {fillCaption(step.title, run.records)}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {fillCaption(step.body, run.records)}
            </p>
          </div>

          {mode === "play" ? (
            <div className="mt-3 flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                Playing for you · click anywhere to take over
              </p>
              <div className="flex shrink-0 gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setMode("guided")}
                >
                  Pause
                </Button>
                <Button size="sm" variant="ghost" onClick={end}>
                  Skip tour
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-between gap-2">
              <Button size="sm" variant="ghost" onClick={end}>
                End tour
              </Button>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setMode("play")}
                >
                  Play
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={run.index === 0}
                  onClick={() => go(-1)}
                >
                  Back
                </Button>
                <Button size="sm" onClick={() => go(1)}>
                  {isLast ? "Finish" : "Next"}
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      {offered && (
        <DemoTourStartCard
          tour={offered}
          onStart={(m) => void start(offered.id, m)}
          onDismiss={() => {
            setOffer(null);
            setCardDismissed(true);
          }}
        />
      )}

      <Dialog
        open={!!result}
        onOpenChange={(open) => {
          if (!open) setResult(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{result?.result.title}</DialogTitle>
            <DialogDescription>{result?.result.body}</DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex flex-col gap-2">
            <Button onClick={() => setResult(null)}>Keep exploring</Button>
            <Button asChild variant="outline">
              <a href={SIGNUP_URL}>Start your free store</a>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

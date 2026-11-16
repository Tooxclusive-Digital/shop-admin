"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Pause, Play, X } from "lucide-react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { cn } from "@/lib/utils";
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
  targetTexts,
  type TourDefinition,
  type TourHelpers,
  type TourRecords,
  type TourRef,
} from "../tour-types";
import { DemoTourStartCard } from "./demo-tour-start-card";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const visible = (el: HTMLElement) => el.getClientRects().length > 0;

/** The element a target means, if it's on the page now. */
function query(target: TourRef, records: TourRecords): HTMLElement | null {
  if (target instanceof HTMLElement) {
    return target.isConnected && visible(target) ? target : null;
  }
  const selector = typeof target === "string" ? target : target.selector;
  const found = [...document.querySelectorAll<HTMLElement>(selector)].filter(
    visible,
  );
  if (typeof target === "string") return found[0] ?? null;
  // Text whose record is missing means the row isn't there to find.
  const texts = targetTexts(target, records);
  if (!texts.length) return null;
  const has = (el: HTMLElement, wanted: string[]) => {
    const text = (el.textContent ?? "").toLowerCase();
    return wanted.every((t) => text.includes(t.toLowerCase()));
  };
  // The innermost match: "section" with "Sales by channel" means that
  // panel, not the page section around it.
  const innermost = (wanted: string[]) => {
    const matches = found.filter((el) => has(el, wanted));
    return (
      matches.find((el) => !matches.some((o) => o !== el && el.contains(o))) ??
      null
    );
  };
  return innermost(texts) ?? innermost(texts.slice(0, 1));
}

/** Waits for an element to be on screen: a page loading, a dialog opening. */
async function waitFor(
  target: TourRef,
  records: TourRecords,
  isCancelled: () => boolean,
  timeoutMs = 12_000,
): Promise<HTMLElement | null> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (isCancelled()) return null;
    const el = query(target, records);
    if (el) return el;
    await sleep(150);
  }
  return null;
}

/**
 * Clicks as a person would. Radix tabs switch on mouse-down, not click, so
 * a tab gets the whole press; anything else just the click, so nothing
 * that also listens for presses fires twice.
 */
function press(el: HTMLElement) {
  if (el.getAttribute("role") === "tab") {
    const opts = { bubbles: true, cancelable: true, view: window, button: 0 };
    el.dispatchEvent(new PointerEvent("pointerdown", opts));
    el.dispatchEvent(new MouseEvent("mousedown", opts));
    el.dispatchEvent(new PointerEvent("pointerup", opts));
    el.dispatchEvent(new MouseEvent("mouseup", opts));
  }
  el.click();
}

/**
 * Types into an input or text area a letter at a time, through the native
 * setter so React sees each change as if typed.
 */
async function typeInto(
  el: HTMLElement,
  text: string,
  isCancelled: () => boolean,
) {
  if (
    !(el instanceof HTMLInputElement) &&
    !(el instanceof HTMLTextAreaElement)
  ) {
    return;
  }
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const setValue = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  el.focus();
  if (!text) {
    setValue?.call(el, "");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }
  for (let i = 1; i <= text.length; i++) {
    if (isCancelled()) return;
    setValue?.call(el, text.slice(0, i));
    el.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(45);
  }
}

/**
 * Helpers for a tour's tidy-up, which runs once the tour has ended: no
 * ring to move, and nothing to cancel it.
 */
function tidyHelpers(records: TourRecords): TourHelpers {
  const never = () => false;
  return {
    records,
    find: (t, ms = 3_000) => waitFor(t, records, never, ms),
    has: (t) => !!query(t, records),
    click: async (t) => {
      const el = await waitFor(t, records, never, 3_000);
      if (el) press(el);
      return !!el;
    },
    type: async (t, text) => {
      const el = await waitFor(t, records, never, 3_000);
      if (el) await typeInto(el, text, never);
      return !!el;
    },
    ring: async () => false,
    pause: sleep,
    cancelled: never,
  };
}

/** Runs a tour's tidy-up, if it has one; it never stops the tour ending. */
function tidy(tour: TourDefinition, records: TourRecords) {
  if (!tour.tidy) return;
  void tour.tidy(tidyHelpers(records)).catch(() => {});
}

/**
 * How long a caption stays up when playing: long enough to read once, at
 * a brisk pace (about 9 s for a two-line caption).
 */
function dwellFor(title: string, body: string) {
  return Math.min(11_000, Math.max(5_000, 3_000 + 50 * (title + body).length));
}

/** Closes the dialog a step opened. Never its submit button: tours save nothing. */
function closeDialog() {
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
}

type Run = { tour: TourDefinition; records: TourRecords; index: number };

/** The corner the caption card takes, with its margin. */
const CARD_ROOM = { width: 480, height: 300 };

/**
 * The caption card is the primary colour, like the demo bar, so it stands
 * out on the admin's white pages. Its buttons are the demo bar's: outlined
 * in white, and Next inverted (coloured through the variables, as
 * globals.css greys text-primary links in dark mode).
 */
const ON_PRIMARY = {
  outline:
    "border-primary-foreground/50 bg-transparent text-sm text-primary-foreground shadow-none hover:bg-primary-foreground/15 hover:text-primary-foreground",
  solid:
    "bg-primary-foreground px-4 text-sm font-semibold text-[var(--primary)] hover:bg-primary-foreground/90 dark:text-[var(--background)]",
};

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
      const running = runRef.current;
      if (running) tidy(running.tour, running.records);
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
    const r = runRef.current;
    if (r) tidy(r.tour, r.records);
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
      tidy(r.tour, r.records);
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

    const records = run.records;
    const helpers: TourHelpers = {
      records,
      find: (t, ms = 6_000) => waitFor(t, records, isCancelled, ms),
      has: (t) => !!query(t, records),
      click: async (t) => {
        const el = await waitFor(t, records, isCancelled, 6_000);
        if (!el || cancelled) return false;
        press(el);
        return true;
      },
      type: async (t, text) => {
        const el = await waitFor(t, records, isCancelled, 6_000);
        if (!el || cancelled) return false;
        await typeInto(el, fillCaption(text, records), isCancelled);
        return true;
      },
      ring: async (t) => {
        const el = await waitFor(t, records, isCancelled, 6_000);
        if (!el || cancelled) return false;
        focus(el);
        return true;
      },
      pause: sleep,
      cancelled: isCancelled,
    };

    void (async () => {
      await sleep(0);
      const route = step.route(run.records);
      if (!route) return go(direction.current);
      // A route with a query (the board's ?month=all) is compared whole.
      const here = () =>
        route.includes("?")
          ? window.location.pathname + window.location.search
          : window.location.pathname;
      if (here() !== route) {
        router.push(route);
        // Two order pages share their markup: wait for the new address
        // before looking, or the ring lands on the page being left.
        const leftAt = Date.now();
        while (here() !== route && Date.now() - leftAt < 10_000) {
          if (cancelled) return;
          await sleep(100);
        }
      }
      const el = await waitFor(step.target, records, isCancelled);
      if (cancelled) return;
      if (!el) return go(direction.current);
      focus(el);
      setShown(run.index);
      for (const action of step.actions ?? []) {
        if (cancelled) return;
        let done = true;
        try {
          if (action.kind === "pause") await sleep(action.ms);
          else if (action.kind === "run") await action.run(helpers);
          else if (action.kind === "type")
            done = await helpers.type(action.target, action.text);
          else if (action.kind === "click")
            done = await helpers.click(action.target);
          else done = await helpers.ring(action.target);
        } catch {
          done = false;
        }
        // Something it needed isn't there: show the step as it stands.
        if (!done) break;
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
      // The tour's own presses aren't the visitor taking over.
      if (!e.isTrusted) return;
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
  // Bottom right, unless the ring is down there under the card and the
  // bottom left is clear: then it moves across.
  const cardOnLeft =
    !!rect &&
    typeof window !== "undefined" &&
    rect.right > window.innerWidth - CARD_ROOM.width &&
    rect.bottom > window.innerHeight - CARD_ROOM.height &&
    rect.left > CARD_ROOM.width;
  const resultIcon = result?.result.icon;
  const nextTour = result?.result.next
    ? DEMO_TOURS.find((t) => t.id === result.result.next)
    : undefined;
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
          className={cn(
            "pointer-events-auto fixed bottom-20 z-[90] w-[min(440px,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-primary text-primary-foreground shadow-2xl md:bottom-6",
            cardOnLeft ? "left-4 md:left-6" : "right-4 md:right-6",
          )}
        >
          <div className="p-5">
            {/* How far along, at a glance: one segment a step. */}
            <div aria-hidden className="mb-3 flex gap-1">
              {run.tour.steps.map((_, i) => (
                <span
                  key={i}
                  className={
                    i <= (shown ?? 0)
                      ? "h-1 flex-1 rounded-full bg-primary-foreground"
                      : "h-1 flex-1 rounded-full bg-primary-foreground/25"
                  }
                />
              ))}
            </div>

            <div
              className={
                loading
                  ? "opacity-60 transition-opacity duration-200 motion-reduce:transition-none"
                  : "transition-opacity duration-200 motion-reduce:transition-none"
              }
            >
              <p className="text-xs font-semibold tracking-wide text-primary-foreground/75 uppercase">
                {(shown ?? 0) + 1} of {run.tour.steps.length}
              </p>
              <h2 className="mt-1.5 text-lg leading-snug font-semibold">
                {fillCaption(step.title, run.records)}
              </h2>
              <p className="mt-1.5 text-[15px] leading-relaxed text-primary-foreground/85">
                {fillCaption(step.body, run.records)}
              </p>
            </div>

            {mode === "play" ? (
              <>
                <p className="mt-4 text-[13px] text-primary-foreground/75">
                  Playing for you · click anywhere to take over
                </p>
                <div className="mt-2.5 flex gap-2">
                  <Button
                    variant="outline"
                    className={ON_PRIMARY.outline}
                    onClick={() => setMode("guided")}
                  >
                    <Pause aria-hidden />
                    Pause
                  </Button>
                  <Button
                    variant="outline"
                    className={ON_PRIMARY.outline}
                    onClick={end}
                  >
                    <X aria-hidden />
                    Skip tour
                  </Button>
                </div>
              </>
            ) : (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className={ON_PRIMARY.outline}
                    onClick={end}
                  >
                    <X aria-hidden />
                    End tour
                  </Button>
                  <Button
                    variant="outline"
                    className={ON_PRIMARY.outline}
                    onClick={() => setMode("play")}
                  >
                    <Play aria-hidden />
                    Play
                  </Button>
                </div>
                <div className="ml-auto flex gap-2">
                  <Button
                    variant="outline"
                    className={ON_PRIMARY.outline}
                    disabled={run.index === 0}
                    onClick={() => go(-1)}
                  >
                    Back
                  </Button>
                  <Button className={ON_PRIMARY.solid} onClick={() => go(1)}>
                    {isLast ? "Finish" : "Next"}
                  </Button>
                </div>
              </div>
            )}
          </div>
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
          <DialogHeader className="items-center text-center sm:text-center">
            {resultIcon && (
              <span
                aria-hidden
                className="mb-2 flex size-14 items-center justify-center rounded-full"
                style={{ backgroundColor: resultIcon.color }}
              >
                <resultIcon.Icon className="size-8 text-white" />
              </span>
            )}
            <DialogTitle>{result?.result.title}</DialogTitle>
            <DialogDescription>{result?.result.body}</DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex flex-col items-center gap-3">
            {/* With a next tour, the two choices share the row equally;
                without, Keep exploring fills it. */}
            <div className="flex w-full gap-2">
              <Button className="flex-1" onClick={() => setResult(null)}>
                Keep exploring
              </Button>
              {nextTour && (
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setResult(null);
                    void start(nextTour.id, mode);
                  }}
                >
                  Next tour: {nextTour.title}
                </Button>
              )}
            </div>
            {/* A link under the buttons, like "Explore on my own" on the
                start card; text-foreground, since globals.css greys
                text-primary links in dark mode. */}
            <a
              href={SIGNUP_URL}
              className="text-sm font-medium text-foreground underline underline-offset-4 hover:text-foreground/80"
            >
              Start your free store
            </a>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

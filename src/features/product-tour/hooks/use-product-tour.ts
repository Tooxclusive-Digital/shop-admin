"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { driver, type Config } from "driver.js";
import "driver.js/dist/driver.css";
import "../ui/product-tour-theme.css";
import type { TourStep } from "../config/overview-tour.config";

const SEEN_PREFIX = "product-tour:seen:";
const RESUME_PREFIX = "product-tour:resume:";

function hasSeenTour(tourId: string) {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(SEEN_PREFIX + tourId) === "1";
  } catch {
    return false;
  }
}

function markTourSeen(tourId: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SEEN_PREFIX + tourId, "1");
  } catch {
    // Storage can throw in private-browsing/quota-exceeded contexts —
    // worst case the tour just replays next visit, not worth surfacing.
  }
}

// Cross-page resume state lives in sessionStorage, not localStorage — it's
// transient "mid-tour, on my way to the next page" state, not a permanent
// preference, and shouldn't survive across browser sessions or bleed into
// a different tab that happens to load the same tourId.
function readResumeIndex(tourId: string): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(RESUME_PREFIX + tourId);
    return raw === null ? null : Number(raw);
  } catch {
    return null;
  }
}

function writeResumeIndex(tourId: string, index: number) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(RESUME_PREFIX + tourId, String(index));
  } catch {
    // ignore
  }
}

function clearResumeIndex(tourId: string) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(RESUME_PREFIX + tourId);
  } catch {
    // ignore
  }
}

/**
 * Thin wrapper around driver.js — adds our own popover skin (see
 * product-tour-theme.css), a dot-based progress indicator, per-tour
 * "seen it" persistence, and cross-page continuation: a step can carry a
 * `route`, and when Next would move to a step on a different route, this
 * navigates there first and resumes once that page's own data-tour
 * anchors exist (rather than driver.js — which only knows about the
 * current DOM — trying and failing to find them).
 */
export function useProductTour(
  tourId: string,
  steps: TourStep[],
  options?: { onFinished?: () => void },
) {
  const driverRef = useRef<ReturnType<typeof driver> | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const onFinishedRef = useRef(options?.onFinished);
  onFinishedRef.current = options?.onFinished;

  const renderDots = useCallback((config: Config, activeIndex: number) => {
    return () => {
      const total = config.steps?.length ?? 0;
      const dots = document.createElement("div");
      dots.className = "product-tour-dots";
      for (let i = 0; i < total; i++) {
        const dot = document.createElement("span");
        dot.className = "product-tour-dot";
        dot.dataset.active = String(i === activeIndex);
        dots.appendChild(dot);
      }
      return dots;
    };
  }, []);

  const start = useCallback(
    (opts?: { fromStep?: number }) => {
      const startIndex = opts?.fromStep ?? 0;

      const instance = driver({
        showProgress: false, // replaced by our own dot indicator below
        animate: true,
        allowClose: true,
        overlayOpacity: 0, // we paint our own overlay tint in the theme CSS
        stagePadding: 6,
        stageRadius: 8,
        popoverClass: "product-tour-popover",
        smoothScroll: true,
        // A step whose route doesn't match the current page (shouldn't
        // normally happen given the navigation handling below, but is a
        // safety net against a stale/bad step list) is skipped rather
        // than erroring.
        skipMissingElement: true,
        // Cross-page steps land on a freshly-navigated route whose data
        // (and therefore its data-tour anchor) may still be mid-fetch —
        // e.g. the customizer waits on useStorefrontResolvedConfig
        // before rendering past a loading placeholder. driver.js polls
        // via MutationObserver for up to this long before giving up on
        // a step's element, instead of a single-frame guess that would
        // reliably lose that race on any real network fetch.
        waitForElement: 4000,
        steps,
        onPopoverRender: (popover, { config, state }) => {
          const activeIndex = state.activeIndex ?? 0;
          const dotsBuilder = renderDots(config, activeIndex);
          const dots = dotsBuilder();
          popover.progress.replaceChildren(dots);
        },
        onNextClick: (_element, _step, { state }) => {
          const currentIndex = state.activeIndex ?? 0;
          const nextIndex = currentIndex + 1;
          const nextStep = steps[nextIndex] as TourStep | undefined;

          if (nextStep?.route && nextStep.route !== pathname) {
            writeResumeIndex(tourId, nextIndex);
            instance.destroy();
            router.push(nextStep.route);
            return;
          }

          instance.moveNext();
        },
        onDestroyed: () => {
          // Only mark "seen" on a real finish/close — a destroy() call
          // triggered by our own cross-page navigation (above) has
          // already written a resume index, so it shouldn't also count
          // as "done" and suppress the auto-play on the next page.
          if (readResumeIndex(tourId) === null) {
            markTourSeen(tourId);
            onFinishedRef.current?.();
          }
        },
      });

      driverRef.current = instance;
      instance.drive(startIndex);
    },
    [steps, tourId, pathname, router, renderDots],
  );

  const stop = useCallback(() => {
    driverRef.current?.destroy();
  }, []);

  useEffect(() => stop, [stop]);

  // Resume a cross-page tour once we've landed on the step's route. This
  // runs on every page (the hook is only actually instantiated from
  // AdminTopNav, which is mounted on every admin route, so this fires on
  // every navigation).
  useEffect(() => {
    const resumeIndex = readResumeIndex(tourId);
    if (resumeIndex === null) return;

    const step = steps[resumeIndex] as TourStep | undefined;
    if (!step || (step.route && step.route !== pathname)) return;

    clearResumeIndex(tourId);
    // No artificial defer here — driver's own waitForElement (set above)
    // is what actually polls for the new page's data-tour anchor to
    // mount, rather than guessing how long its data fetch will take.
    start({ fromStep: resumeIndex });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return { start, stop, hasSeenTour: () => hasSeenTour(tourId) };
}

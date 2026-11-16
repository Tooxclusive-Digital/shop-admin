"use client";

import { Button } from "@/shared/ui/button";
import type { TourDefinition } from "../tour-types";
import type { TourMode } from "../tours";

/**
 * Over Home on a first visit, or when a tour link offers one: the tour,
 * and the three ways to see the demo, as AltarDesk offers them. "Play it
 * for me" leads: most visitors arrive from a message and want to watch.
 */
export function DemoTourStartCard({
  tour,
  onStart,
  onDismiss,
}: {
  tour: TourDefinition;
  onStart: (mode: TourMode) => void;
  onDismiss: () => void;
}) {
  return (
    <section
      aria-label="Guided tour"
      className="fixed top-1/3 left-1/2 z-[60] w-[min(420px,calc(100vw-2rem))] -translate-x-1/2 rounded-xl border bg-card p-5 shadow-2xl"
    >
      <p className="text-xs font-semibold tracking-wide text-primary uppercase">
        Guided tour · {tour.length}
      </p>
      <h2 className="mt-1 text-lg font-semibold text-foreground">
        {tour.title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{tour.summary}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => onStart("play")}>Play it for me</Button>
        <Button variant="outline" onClick={() => onStart("guided")}>
          Take the tour
        </Button>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="mt-3 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        Explore on my own
      </button>
    </section>
  );
}

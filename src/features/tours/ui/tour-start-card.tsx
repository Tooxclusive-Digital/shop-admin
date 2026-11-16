"use client";

import { Button } from "@/shared/ui/button";
import type { TourDefinition } from "../tour-types";
import { TOURS, openToursDialog, type TourMode } from "../tours";

/**
 * When a tour link offers one (`?tour=whatsapp`, from a help article or
 * an email): the tour, and the ways to see it. "Play it for me" leads:
 * most people arrive from a message and want to watch.
 */
export function TourStartCard({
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
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <button
          type="button"
          onClick={onDismiss}
          className="text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          Not now
        </button>
        {TOURS.length > 1 && (
          <button
            type="button"
            onClick={() => {
              onDismiss();
              openToursDialog();
            }}
            className="text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            See all tours
          </button>
        )}
      </div>
    </section>
  );
}

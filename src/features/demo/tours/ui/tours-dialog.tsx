"use client";

import { useEffect, useState } from "react";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { IS_DEMO } from "../../is-demo";
import {
  DEMO_TOURS,
  OPEN_TOURS_EVENT,
  demoTourLink,
  openToursDialog,
  startDemoTour,
  type TourMode,
} from "../tours";

const MODES: { mode: TourMode; label: string }[] = [
  { mode: "play", label: "Play it for me" },
  { mode: "guided", label: "Take the tour" },
];

/**
 * Every guided tour (docs/demo/tours.md), each with its length, what it
 * shows, and both ways to see it. It opens from "Tours" in the demo bar and
 * "Guided tours" in the account menu. A dialog rather than a menu, so each
 * tour can say what it's about.
 *
 * In the demo a tour plays right here. In a real store it opens on the
 * demo in a new tab: the tours walk through Ìtura's records, and must
 * never act on a merchant's own orders.
 */
export function ToursDialog() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_TOURS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_TOURS_EVENT, onOpen);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-[560px] bg-background">
        <DialogHeader>
          <DialogTitle>Guided tours</DialogTitle>
          <DialogDescription>
            {IS_DEMO
              ? "Each one plays by itself, or you can step through it. Click anywhere while it plays to take over."
              : "Each one runs on Ìtura, our demo store, in a new tab, so nothing in your store changes."}
          </DialogDescription>
        </DialogHeader>

        <ul className="mt-4 divide-y rounded-[10px] border">
          {DEMO_TOURS.map((tour) => (
            <li
              key={tour.id}
              className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">
                  {tour.title}
                  <span className="ml-1.5 font-normal text-muted-foreground">
                    · {tour.length}
                  </span>
                </p>
                <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                  {tour.summary}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                {MODES.map(({ mode, label }) => {
                  const variant = mode === "play" ? "default" : "outline";
                  return IS_DEMO ? (
                    <Button
                      key={mode}
                      size="sm"
                      variant={variant}
                      onClick={() => {
                        setOpen(false);
                        startDemoTour(tour.id, mode);
                      }}
                    >
                      {label}
                    </Button>
                  ) : (
                    <Button key={mode} size="sm" variant={variant} asChild>
                      <a
                        href={demoTourLink(tour.id, mode)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setOpen(false)}
                      >
                        {label}
                      </a>
                    </Button>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

/** "Tours" in the demo bar. */
export function DemoToursButton() {
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={openToursDialog}
      className="shrink-0 border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
    >
      Tours
    </Button>
  );
}

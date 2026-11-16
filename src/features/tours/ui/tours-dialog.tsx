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
import {
  OPEN_TOURS_EVENT,
  TOURS,
  canOpen,
  startTour,
  type OpenLinks,
  type TourMode,
} from "../tours";

const MODES: { mode: TourMode; label: string }[] = [
  { mode: "play", label: "Play it for me" },
  { mode: "guided", label: "Take the tour" },
];

/**
 * Every guided tour this person can take, each with its length, what it
 * shows, and both ways to see it. It opens from "Guided tours" in the
 * account menu. A dialog rather than a menu, so each tour can say what
 * it's about.
 *
 * Tours run here, on the store's own records, and never save anything.
 * One whose pages this person's plan, role or plugins hide isn't listed.
 */
export function ToursDialog() {
  const [open, setOpen] = useState(false);
  const [links, setLinks] = useState<OpenLinks>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      setLinks((e as CustomEvent<{ open: OpenLinks }>).detail?.open ?? null);
      setOpen(true);
    };
    window.addEventListener(OPEN_TOURS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_TOURS_EVENT, onOpen);
  }, []);

  const tours = TOURS.filter((t) => canOpen(t.needs, links));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-[560px] bg-background">
        <DialogHeader>
          <DialogTitle>Guided tours</DialogTitle>
          <DialogDescription>
            Each one plays by itself on your store, or you can step through it.
            Nothing is saved, and clicking anywhere while it plays lets you take
            over.
          </DialogDescription>
        </DialogHeader>

        <ul className="mt-4 divide-y rounded-[10px] border">
          {tours.map((tour) => (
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
                <p className="mt-0.5 text-[13.5px] text-muted-foreground">
                  {tour.summary}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                {MODES.map(({ mode, label }) => (
                  <Button
                    key={mode}
                    size="sm"
                    variant={mode === "play" ? "default" : "outline"}
                    onClick={() => {
                      setOpen(false);
                      startTour(tour.id, mode, links);
                    }}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { DEMO_TOURS, startDemoTour, type TourMode } from "../tours";

/**
 * "Tours" in the demo bar: every tour in a dialog, each with its length,
 * what it shows, and both ways to see it. A dialog rather than a menu, so
 * five tours can each say what they're about.
 */
export function DemoToursButton() {
  const [open, setOpen] = useState(false);

  const start = (id: string, mode: TourMode) => {
    setOpen(false);
    startDemoTour(id, mode);
  };

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        onClick={() => setOpen(true)}
        className="shrink-0 border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
      >
        Tours
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[560px] bg-background">
          <DialogHeader>
            <DialogTitle>Guided tours</DialogTitle>
            <DialogDescription>
              Each one plays by itself, or you can step through it. Click
              anywhere while it plays to take over.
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
                  <Button size="sm" onClick={() => start(tour.id, "play")}>
                    Play it for me
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => start(tour.id, "guided")}
                  >
                    Take the tour
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}

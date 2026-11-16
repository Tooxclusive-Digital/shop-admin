"use client";

import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { DEMO_TOURS, startDemoTour } from "../tours";

/** "Tours" in the demo bar: every tour, played or stepped through. */
export function DemoToursMenu() {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="shrink-0 border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
        >
          Tours
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {DEMO_TOURS.map((tour, i) => (
          <div key={tour.id}>
            {i > 0 && <DropdownMenuSeparator />}
            <DropdownMenuLabel>
              {tour.title}
              <span className="ml-1 font-normal text-muted-foreground">
                · {tour.length}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => startDemoTour(tour.id, "play")}>
              Play it for me
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => startDemoTour(tour.id, "guided")}
            >
              Take the tour
            </DropdownMenuItem>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

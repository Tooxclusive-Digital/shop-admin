"use client";

import { Snowflake } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useHolidaySnow } from "../hooks/use-holiday-snow";

/**
 * Turns the snow on Home off and on, remembered in this browser. Gone once
 * the season is over, and for anyone with reduced motion, who has no snow.
 */
export function HolidaySnowToggle({ className }: { className?: string }) {
  const { inSeason, wanted, setWanted } = useHolidaySnow();
  if (!inSeason) return null;

  const label = wanted ? "Turn snow off" : "Turn snow on";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => setWanted(!wanted)}
          aria-label={label}
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-md border border-input bg-background shadow-xs transition-colors hover:bg-muted focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 focus-visible:outline-none motion-reduce:hidden",
            wanted ? "text-primary" : "text-muted-foreground",
            className,
          )}
        >
          <Snowflake aria-hidden className="size-4" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

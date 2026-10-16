"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

export type FilterChip<T extends string> = {
  value: T;
  label: string;
  icon?: React.ReactNode;
  count?: number;
  showZero?: boolean;
  disabled?: boolean;
};

interface FilterChipsProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  chips: FilterChip<T>[];

  /** layout */
  wrap?: boolean; // default true
  scrollable?: boolean; // horizontal scroll instead of wrap

  /** Icons alone, each label in a tooltip (and read out by a screen
   *  reader). Every chip needs an icon. */
  iconOnly?: boolean;
  /** As tall as a select beside it (38px) rather than a search input. */
  compact?: boolean;

  className?: string;
}

/**
 * The status filter above a list (All · Paid · Fulfilled …), in the
 * manner of the deal page's stage bar: joined grey blocks, the selected
 * one solid brand blue, the blue sliding to the block picked. Square
 * blocks rather than the stage bar's chevrons: filters aren't steps.
 *
 * Icon-only controls (board or list, mine or everyone's) keep a quiet
 * track with a brand-blue thumb that slides to the selected icon.
 */
export function FilterChips<T extends string>({
  value,
  onChange,
  chips,
  wrap = true,
  scrollable = false,
  iconOnly = false,
  compact = false,
  className,
}: FilterChipsProps<T>) {
  // Each instance gets its own layout group, so two controls on one
  // page don't trade thumbs.
  const groupId = useId();
  const reduceMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  // A row that doesn't wrap scrolls sideways rather than running off
  // the screen, whichever of the two props asked for it. Blocks never
  // wrap: a row of joined blocks broken over two lines reads as two
  // controls, so they scroll like the stage bar does.
  const scrolls = !iconOnly || scrollable || !wrap;
  // Which ends of a scrolling row have filters hidden past them.
  const [hidden, setHidden] = useState({ start: false, end: false });

  // A cut-off label alone doesn't say "swipe for more", so a row with
  // filters out of view fades on that side. The ResizeObserver's first
  // callback, on observe, gives the starting state.
  useEffect(() => {
    const track = trackRef.current;
    if (!scrolls || !track) return;
    const update = () =>
      setHidden({
        start: track.scrollLeft > 1,
        end: track.scrollLeft + track.clientWidth < track.scrollWidth - 1,
      });
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", update);
    };
  }, [scrolls]);

  // A scrolling row keeps the selected filter in view — one picked
  // further along on a phone would otherwise sit off-screen. Scrolls the
  // row only: scrollIntoView would move the whole page too.
  useEffect(() => {
    const track = trackRef.current;
    if (!scrolls || !track) return;
    const active = track.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!active) return;
    const behavior = reduceMotion ? "auto" : "smooth";
    const start = active.offsetLeft;
    const end = start + active.offsetWidth;
    if (start < track.scrollLeft) {
      track.scrollTo({ left: start - 4, behavior });
    } else if (end > track.scrollLeft + track.clientWidth) {
      track.scrollTo({ left: end - track.clientWidth + 4, behavior });
    }
  }, [value, scrolls, reduceMotion]);

  const fade = 24;
  const mask = scrolls
    ? `linear-gradient(to right, ${hidden.start ? "transparent" : "black"}, black ${fade}px, black calc(100% - ${fade}px), ${hidden.end ? "transparent" : "black"})`
    : undefined;

  const shown = chips.filter(
    (c) => c.showZero !== false || (c.count ?? 0) > 0 || c.value === value,
  );
  const isDisabled = (c: FilterChip<T>) =>
    c.disabled ?? (c.showZero === false && (c.count ?? 0) === 0);

  if (!iconOnly) {
    return (
      <div className={cn("max-w-full min-w-0", className)}>
        <motion.div
          ref={trackRef}
          role="group"
          layoutScroll
          style={{ maskImage: mask, WebkitMaskImage: mask }}
          className="no-scrollbar flex min-w-0 gap-[3px] overflow-x-auto"
        >
          <LayoutGroup id={groupId}>
            {shown.map((c, i) => {
              const active = value === c.value;
              const disabled = isDisabled(c);
              // Rounded at the two outer ends only, like the stage bar;
              // the corners between blocks are square.
              const radius = blockRadius(i === 0, i === shown.length - 1);
              return (
                <button
                  key={c.value}
                  type="button"
                  aria-pressed={active}
                  disabled={disabled}
                  onClick={() => onChange(c.value)}
                  style={{ borderRadius: radius }}
                  className={cn(
                    // As tall as the search Input beside it.
                    "relative flex h-10 shrink-0 cursor-pointer items-center gap-1.5 bg-muted px-3.5 text-[13px] whitespace-nowrap transition-colors outline-none select-none md:h-12 md:px-4",
                    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                    compact && "h-[38px] md:h-[38px] md:px-3.5",
                    active
                      ? "font-semibold text-primary-foreground"
                      : "font-medium text-foreground/75 hover:bg-secondary hover:text-foreground",
                    disabled &&
                      "cursor-not-allowed opacity-50 hover:bg-muted hover:text-foreground/75",
                  )}
                >
                  {/* The blue slides to the block picked. Its corners are
                      set in style, so they ease from one block's shape to
                      the next instead of stretching. */}
                  {active && (
                    <motion.span
                      layoutId="block"
                      aria-hidden
                      className="absolute inset-0 bg-primary shadow-[0_1px_2px_rgb(0_80_163/0.3)]"
                      style={{ borderRadius: radius }}
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 500, damping: 38 }
                      }
                    />
                  )}
                  {c.icon && (
                    <span
                      aria-hidden
                      className="relative [&_svg]:size-3.5 [&_svg]:shrink-0"
                    >
                      {c.icon}
                    </span>
                  )}
                  <span className="relative">{c.label}</span>
                  {typeof c.count === "number" && (
                    <span
                      className={cn(
                        "relative min-w-5 rounded-full px-1.5 text-center text-[11px] leading-[18px] font-semibold tabular-nums",
                        active
                          ? "bg-white/20 text-primary-foreground"
                          : "bg-foreground/[0.06] text-muted-foreground",
                      )}
                    >
                      {c.count}
                    </span>
                  )}
                </button>
              );
            })}
          </LayoutGroup>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={cn("max-w-full min-w-0", className)}>
      {/* The track stays put; only the buttons inside scroll and fade,
          so its edges never fade with them. The scroller carries the
          padding, so the thumb's shadow isn't clipped by its overflow. */}
      <div className="inline-flex max-w-full rounded-lg bg-muted ring-1 ring-border ring-inset">
        <motion.div
          ref={trackRef}
          role="group"
          layoutScroll
          style={{ maskImage: mask, WebkitMaskImage: mask }}
          className={cn(
            "relative flex min-w-0 gap-0.5 p-1",
            scrolls ? "no-scrollbar overflow-x-auto" : "flex-wrap",
          )}
        >
          <LayoutGroup id={groupId}>
            {shown.map((c) => {
              const active = value === c.value;
              const disabled = isDisabled(c);

              // h-8 / md:h-10 plus the track's padding makes the control
              // exactly as tall as the search Input beside it.
              const button = (
                <button
                  key={c.value}
                  type="button"
                  aria-pressed={active}
                  aria-label={iconOnly ? c.label : undefined}
                  disabled={disabled}
                  onClick={() => onChange(c.value)}
                  className={cn(
                    "relative flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3 text-[13px] font-medium md:h-10 md:px-3.5 md:text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-ring",
                    compact && "h-[30px] md:h-[30px]",
                    iconOnly && "px-2.5 md:px-2.5",
                    active
                      ? "text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                    disabled &&
                      "cursor-not-allowed opacity-50 hover:text-muted-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="thumb"
                      aria-hidden
                      className="absolute inset-0 rounded-md bg-primary shadow-[0_1px_2px_rgb(0_80_163/0.3)]"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 500, damping: 38 }
                      }
                    />
                  )}
                  {c.icon && (
                    <span
                      aria-hidden
                      className={cn(
                        "relative [&_svg]:shrink-0",
                        iconOnly ? "[&_svg]:size-4" : "[&_svg]:size-3.5",
                      )}
                    >
                      {c.icon}
                    </span>
                  )}
                  {!iconOnly && <span className="relative">{c.label}</span>}
                  {typeof c.count === "number" && (
                    <span
                      className={cn(
                        "relative min-w-5 rounded-full px-1.5 text-center text-[11px] leading-[18px] font-semibold tabular-nums",
                        active
                          ? "bg-white/20 text-primary-foreground"
                          : "bg-foreground/[0.06] text-muted-foreground",
                      )}
                    >
                      {c.count}
                    </span>
                  )}
                </button>
              );
              if (!iconOnly) return button;
              return (
                <Tooltip key={c.value}>
                  <TooltipTrigger asChild>{button}</TooltipTrigger>
                  <TooltipContent side="bottom" sideOffset={6}>
                    {c.label}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </LayoutGroup>
        </motion.div>
      </div>
    </div>
  );
}

/** A block's corners: rounded at the row's two outer ends, square between. */
function blockRadius(first: boolean, last: boolean): string {
  const end = "8px";
  const inner = "0px";
  return `${first ? end : inner} ${last ? end : inner} ${last ? end : inner} ${first ? end : inner}`;
}

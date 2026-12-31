"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { CARD_LOOK } from "../config/automation-copy";
import type { Automation, LogEntry, RuleKey } from "../types/automations.type";
import { boardGeometry } from "../utils/board-geometry";
import { AiGlobe } from "./ai-globe";
import { AutomationCard } from "./automation-card";

/** Long enough for the dots to go in and come back before the next one. */
const STEP_MS = 4400;

/**
 * The automations as one live drawing: SalesCenta AI in the middle with
 * what's been done and what needs somebody, and a card for each
 * automation around it. One card at a time lights up, going through what
 * really happened lately and what's waiting, and dots run along its line
 * to the middle and back.
 */
export function AutomationsBoardView({
  rules,
  recent,
  canManage,
  playing,
  held,
  onEdit,
  onSee,
}: {
  rules: Automation[];
  recent: LogEntry[];
  canManage: boolean;
  /** Off when it's been paused, or they've asked for less movement. */
  playing: boolean;
  /** A sheet is open over the board, so the light waits. */
  held: boolean;
  onEdit: (rule: RuleKey) => void;
  onSee: (rule: RuleKey) => void;
}) {
  const area = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: Math.round(width), h: Math.round(height) });
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const on = rules.filter((r) => r.mode !== "off");
  const waiting = on.filter((r) => r.waiting > 0);
  const need = waiting.reduce((n, r) => n + r.waiting, 0);
  const today = on.reduce((n, r) => n + r.done.today, 0);
  const week = on.reduce((n, r) => n + r.done.week, 0);

  // Whose turn it is to light up: one that did something, then one that's
  // waiting, and round again.
  const turns = useMemo(() => {
    const live = rules.filter((r) => r.mode !== "off");
    const did = [...new Set(recent.map((e) => e.rule))].filter((key) =>
      live.some((r) => r.key === key),
    );
    const asks = live.filter((r) => r.waiting > 0).map((r) => r.key);
    const mixed = new Set<RuleKey>();
    for (let i = 0; i < Math.max(did.length, asks.length); i++) {
      if (did[i]) mixed.add(did[i]);
      if (asks[i]) mixed.add(asks[i]);
    }
    return [...mixed];
  }, [rules, recent]);

  const [step, setStep] = useState(0);
  const runs = playing && !held && turns.length > 0;
  useEffect(() => {
    if (!runs) return;
    const timer = setInterval(() => {
      if (!document.hidden) setStep((n) => n + 1);
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [runs]);
  const lit = runs ? turns[step % turns.length] : null;

  const [over, setOver] = useState<RuleKey | null>(null);

  const g = useMemo(
    () =>
      size && size.w > 0
        ? boardGeometry(
            size.w,
            size.h,
            rules.map((r) => ({ key: r.key, on: r.mode !== "off" })),
          )
        : null,
    [size, rules],
  );

  return (
    <div
      ref={area}
      className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 pb-3 sm:px-5"
    >
      {g && (
        <div className="relative" style={{ height: g.height }}>
          <svg aria-hidden className="automations-lines">
            <path d={g.lines} className="dotted" />
            {over && !g.rail && on.some((r) => r.key === over) && (
              <path d={g.pathTo(over)} className="dotted is-over" />
            )}
          </svg>

          <section
            aria-label="SalesCenta AI"
            className="absolute flex flex-col items-center text-center"
            style={g.middle}
          >
            <AiGlobe
              size={g.globe}
              still={!playing || held}
              arrival={lit ? step : null}
            />
            <h2 className="mt-[26px] text-[26px] leading-[1.15] font-semibold tracking-[-.015em]">
              SalesCenta AI
            </h2>
            <p className="mt-1.5 text-[15px] text-muted-foreground tabular-nums">
              {today} done today, {week} this week
            </p>
            {waiting.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  const first = g.order.find((key) =>
                    waiting.some((r) => r.key === key),
                  );
                  if (first) onSee(first);
                }}
                className="automations-need mt-5 inline-flex h-12 shrink-0 cursor-pointer items-center gap-2.5 rounded-xl pr-4 pl-5 text-[15.5px] font-semibold"
              >
                {need} {need === 1 ? "needs" : "need"} you
                <ChevronRight
                  aria-hidden
                  className="size-4"
                  strokeWidth={2.4}
                />
              </button>
            ) : (
              <p className="mt-5 flex h-12 items-center text-[15px] text-muted-foreground">
                Nothing needs you
              </p>
            )}
          </section>

          <ul aria-label="Automations">
            {g.order.map((key) => {
              const rule = rules.find((r) => r.key === key)!;
              const { x, y, height } = g.at[key];
              return (
                <AutomationCard
                  key={key}
                  rule={rule}
                  lit={lit === key}
                  style={{ left: x, top: y, width: g.cardW, height }}
                  onEdit={canManage ? () => onEdit(key) : undefined}
                  onSee={() => onSee(key)}
                  onHover={(is) => setOver(is ? key : null)}
                />
              );
            })}
          </ul>

          <svg aria-hidden className="automations-lines">
            <path d={g.ends} className="ends" />
            {lit && (
              <g key={step} className={`automations-${CARD_LOOK[lit].tone}`}>
                <path d={g.pathTo(lit)} pathLength={100} className="line" />
                <path d={g.endsOf(lit)} className="tips" />
                <path
                  d={g.pathFrom(lit)}
                  pathLength={100}
                  className="beads in"
                />
                <path
                  d={g.pathTo(lit)}
                  pathLength={100}
                  className="beads out"
                />
              </g>
            )}
          </svg>
        </div>
      )}
    </div>
  );
}

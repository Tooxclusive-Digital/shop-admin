"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { AssistantMark } from "@/features/assistant/ui/assistant-mark";
import {
  FEEDS,
  IDLE_LINE,
  RULE_COPY,
  SOURCES,
  foundLine,
  sourceOf,
  waitingLine,
  type SourceKey,
} from "../config/automation-copy";
import type { Automation, LogEntry, RuleKey } from "../types/automations.type";
import { boardGeometry } from "../utils/board-geometry";
import { longWhen, shortWhen } from "../utils/dates";
import { useReducedMotion } from "../hooks/use-reduced-motion";

/** Long enough to read the line at the foot before the next one. */
const STEP_MS = 4600;

type Moment = {
  id: string;
  rule: RuleKey;
  source: SourceKey;
  text: string;
  at: string | null;
  /** It ends with a person rather than being done. */
  waiting: boolean;
};

/**
 * The automations as one live drawing: what SalesCenta AI watches on the
 * left, each automation with its switch, and what it last did or what it
 * needs someone for (pink). A light runs along the wires, replaying what
 * really happened lately, with the words at the foot.
 */
export function AutomationsBoardView({
  rules,
  recent,
  canManage,
  held,
  onEdit,
  onSee,
  onFlip,
  onHistory,
}: {
  rules: Automation[];
  recent: LogEntry[];
  canManage: boolean;
  /** A sheet is open over the board, so the light waits. */
  held: boolean;
  onEdit: (rule: RuleKey) => void;
  onSee: (rule: RuleKey) => void;
  onFlip: (rule: Automation) => void;
  onHistory: () => void;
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

  const moments = useMemo<Moment[]>(() => {
    const on = new Set(rules.filter((r) => r.mode !== "off").map((r) => r.key));
    const found = rules
      .filter((r) => on.has(r.key) && r.waiting > 0)
      .map((r) => ({
        id: `found:${r.key}`,
        rule: r.key,
        source: sourceOf(r.key),
        text: foundLine(r.key, r.waiting),
        at: null,
        waiting: true,
      }));
    const did = recent
      .filter((e) => on.has(e.rule))
      .map((e) => ({
        id: `${e.rule}:${e.event}:${e.day}`,
        rule: e.rule,
        source: sourceOf(e.rule, e.event),
        text: e.text,
        at: e.at,
        waiting: false,
      }));
    // One of each in turn, so it isn't all of one and then the other.
    const mixed: Moment[] = [];
    for (let i = 0; i < Math.max(found.length, did.length); i++) {
      if (did[i]) mixed.push(did[i]);
      if (found[i]) mixed.push(found[i]);
    }
    return mixed;
  }, [rules, recent]);

  const calm = useReducedMotion();
  // What they pressed; until then it plays, unless they've asked their
  // computer for less movement.
  const [pressed, setPressed] = useState<boolean | null>(null);
  const playing = pressed ?? !calm;
  const [step, setStep] = useState(0);
  const runs = playing && !held && moments.length > 0;
  useEffect(() => {
    if (!runs) return;
    const timer = setInterval(() => {
      if (!document.hidden) setStep((n) => n + 1);
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [runs]);

  const now = moments.length ? moments[step % moments.length] : null;
  const lit = now && !held && !calm ? now : null;
  const anyOn = rules.some((r) => r.mode !== "off");

  const g = useMemo(
    () =>
      size && size.w > 0
        ? boardGeometry(
            size.w,
            size.h,
            rules.map((r) => ({
              key: r.key,
              on: r.mode !== "off",
              waiting: r.mode !== "off" && r.waiting > 0,
            })),
          )
        : null,
    [size, rules],
  );

  return (
    <>
      <div
        ref={area}
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
      >
        {g && (
          <div
            className="relative"
            style={{ margin: `0 ${g.gutter}px`, height: g.height }}
          >
            <svg
              aria-hidden
              fill="none"
              strokeLinejoin="round"
              className="pointer-events-none absolute top-0 left-0 block size-full overflow-visible"
            >
              <g strokeWidth={1.5}>
                <path d={g.wires.in} stroke="var(--auto-wire)" />
                <path
                  d={g.wires.inOff + g.wires.off}
                  stroke="var(--auto-dim)"
                  strokeDasharray="3 6"
                />
                <path d={g.wires.out} stroke="var(--auto-wire)" />
                <path d={g.wires.hot} stroke="var(--auto-hot)" />
              </g>
              <path d={g.wires.dots} fill="var(--auto-wire)" />
              <path d={g.wires.hotDots} fill="var(--auto-hot)" />
              <path d={g.wires.pins} fill="var(--auto-edge)" />
            </svg>

            <div
              aria-hidden
              key={lit ? `slab-${step}` : "slab"}
              className={cn(
                "absolute border-[1.5px]",
                g.rail ? "rounded-[7px]" : "rounded-xl",
                lit && "automations-think",
              )}
              style={{
                left: g.slab.x,
                top: g.slab.top,
                width: g.slab.width,
                height: g.slab.height,
                borderColor: "var(--auto-edge)",
                background: "var(--auto-slab)",
                animationDelay: ".25s",
              }}
            />

            {lit && (
              <svg
                key={`light-${step}`}
                aria-hidden
                fill="none"
                strokeLinecap="round"
                className="pointer-events-none absolute top-0 left-0 block size-full overflow-visible"
              >
                <Light
                  d={g.pathInto(lit.source, lit.rule)}
                  glow="var(--auto-glow)"
                  core="#fff"
                  className="automations-run-in"
                />
                {!g.rail && (
                  <Light
                    d={g.resultWire(lit.rule)}
                    glow={lit.waiting ? "var(--auto-hot)" : "var(--auto-glow)"}
                    core={lit.waiting ? "var(--auto-hot)" : "var(--auto-glow)"}
                    className="automations-run-out"
                  />
                )}
              </svg>
            )}

            <div
              className="absolute flex flex-col items-center justify-center gap-3.5"
              style={
                g.rail
                  ? { left: g.slab.mid - 13, top: g.slab.top, width: 26 }
                  : {
                      left: g.slab.x,
                      top: g.slab.top,
                      width: g.slab.width,
                      height: g.slab.height,
                    }
              }
            >
              <span
                aria-hidden
                className="flex shrink-0 items-center justify-center rounded-lg bg-white"
                style={{ width: g.rail ? 26 : 30, height: g.rail ? 26 : 30 }}
              >
                <AssistantMark size={20} />
              </span>
              {!g.rail && (
                <span className="rotate-180 text-[14px] font-semibold tracking-[.02em] whitespace-nowrap [writing-mode:vertical-rl]">
                  SalesCenta AI
                </span>
              )}
            </div>

            {!g.rail && (
              <ul aria-label="What it watches">
                {SOURCES.map(({ key, name, Icon }, i) => {
                  const fed = g.feeds(key);
                  // Not this person's to see, or not one the store has.
                  const has = rules.some((r) => FEEDS[key].includes(r.key));
                  return (
                    <li
                      key={key}
                      className="absolute left-0 flex h-6 items-center gap-[9px] text-[14.5px] transition-colors duration-300"
                      style={{
                        top: g.sourceY(i) - 12,
                        color: !fed
                          ? "var(--auto-low)"
                          : lit?.source === key
                            ? "#fff"
                            : "var(--auto-soft)",
                      }}
                    >
                      <Icon size={18} aria-hidden />
                      <span
                        className={cn(
                          g.tight && "sr-only",
                          !fed && has && "line-through",
                        )}
                      >
                        {name}
                        {!fed && has && <span className="sr-only">, off</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}

            <ul aria-label="Automations">
              {rules.map((rule) => (
                <Row
                  key={rule.key}
                  rule={rule}
                  g={g}
                  canManage={canManage}
                  hit={lit?.rule === rule.key ? step : null}
                  onEdit={() => onEdit(rule.key)}
                  onSee={() => onSee(rule.key)}
                  onFlip={() => onFlip(rule)}
                />
              ))}
            </ul>
          </div>
        )}
      </div>

      <div
        className="h-[58px] shrink-0 border-t px-4 md:h-[52px] md:px-9"
        style={{ borderColor: "var(--auto-rule)" }}
      >
        <div className="flex h-full max-w-[1240px] items-center gap-3">
          <Now
            key={now ? `${now.id}-${step}` : "none"}
            moment={now}
            empty={
              anyOn
                ? "Watching. It hasn’t had anything to do yet."
                : "Everything is off."
            }
            animate={!!lit}
          />
          {now && (
            <button
              type="button"
              aria-label={playing ? "Pause" : "Play"}
              onClick={() => setPressed(!playing)}
              className="automations-quiet flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg md:size-8"
            >
              {playing ? (
                <Pause className="size-4" />
              ) : (
                <Play className="size-4 fill-current" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onHistory}
            className="automations-quiet min-h-11 cursor-pointer text-[14px] font-medium whitespace-nowrap underline-offset-[3px] hover:underline md:min-h-8"
          >
            What it did
          </button>
        </div>
      </div>
    </>
  );
}

function Light({
  d,
  glow,
  core,
  className,
}: {
  d: string;
  glow: string;
  core: string;
  className: string;
}) {
  return (
    <>
      {[
        { width: 7, ink: glow, opacity: 0.28 },
        { width: 2.5, ink: core, opacity: 1 },
      ].map((s) => (
        <path
          key={s.width}
          d={d}
          pathLength={100}
          stroke={s.ink}
          strokeWidth={s.width}
          strokeDasharray="11 300"
          strokeDashoffset={12}
          opacity={s.opacity}
          className={className}
        />
      ))}
    </>
  );
}

function Now({
  moment,
  empty,
  animate,
}: {
  moment: Moment | null;
  empty: string;
  animate: boolean;
}) {
  const Icon = moment
    ? SOURCES.find((s) => s.key === moment.source)?.Icon
    : undefined;
  return (
    <span
      className={cn(
        "flex min-w-0 flex-1 items-center gap-2.5 text-[14.5px]",
        animate && "automations-rise",
      )}
    >
      {Icon && (
        <Icon
          size={18}
          aria-hidden
          className="shrink-0"
          style={{ color: "var(--auto-glow)" }}
        />
      )}
      <span className="line-clamp-2 min-w-0 leading-tight md:line-clamp-1">
        {moment?.text ?? empty}
      </span>
      {moment?.at && (
        <span
          className="hidden whitespace-nowrap md:inline"
          style={{ color: "var(--auto-low)" }}
        >
          {longWhen(moment.at)}
        </span>
      )}
    </span>
  );
}

function Row({
  rule,
  g,
  canManage,
  hit,
  onEdit,
  onSee,
  onFlip,
}: {
  rule: Automation;
  g: ReturnType<typeof boardGeometry>;
  canManage: boolean;
  /** The light's step when it's running to this row, to restart the glow. */
  hit: number | null;
  onEdit: () => void;
  onSee: () => void;
  onFlip: () => void;
}) {
  const at = g.at[rule.key];
  const on = rule.mode !== "off";
  const waits = on && rule.waiting > 0;
  const boxH = g.rail ? at.height - 8 : Math.min(44, at.height - 8);
  const name = RULE_COPY[rule.key].name;

  return (
    <li data-rule={rule.key}>
      <div
        key={hit === null ? "box" : `box-${hit}`}
        className={cn(
          "absolute box-border rounded-[10px] border-[1.5px]",
          !on && "border-dashed",
          hit !== null && "automations-think",
        )}
        style={{
          left: g.node.x,
          top: g.rail ? at.top : at.y - boxH / 2,
          width: g.node.width,
          height: boxH,
          borderColor: on ? "var(--auto-edge)" : "var(--auto-dim)",
          background: on ? "var(--auto-chip)" : "transparent",
          animationDelay: ".95s",
        }}
      >
        <div
          className="flex items-center gap-3 pr-3"
          style={{ height: g.rail ? 44 : "100%" }}
        >
          {canManage ? (
            <button
              type="button"
              onClick={onEdit}
              className="min-w-0 flex-1 cursor-pointer self-stretch rounded-[9px] pl-3.5 text-left text-[15px] font-semibold whitespace-nowrap decoration-[1.5px] underline-offset-[3px] hover:underline"
              style={{ color: on ? "#fff" : "var(--auto-low)" }}
            >
              {name}
            </button>
          ) : (
            <span className="min-w-0 flex-1 pl-3.5 text-[15px] font-semibold whitespace-nowrap">
              {name}
            </span>
          )}
          {canManage && (
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={name}
              onClick={onFlip}
              className="relative h-5 w-[34px] shrink-0 cursor-pointer rounded-full p-[3px] transition-colors duration-200 before:absolute before:-inset-x-2.5 before:-inset-y-3 before:content-['']"
              style={{ background: on ? "var(--auto-on)" : "var(--auto-dim)" }}
            >
              <span
                className={cn(
                  "block size-3.5 rounded-full bg-white transition-transform duration-200 motion-reduce:transition-none",
                  on && "translate-x-3.5",
                )}
              />
            </button>
          )}
        </div>
      </div>

      {on && (
        <div
          className="absolute flex items-center"
          style={
            g.rail
              ? waits
                ? {
                    left: g.node.x + 10,
                    top: at.top + 43,
                    width: g.node.width - 20,
                    height: 41,
                  }
                : {
                    left: g.node.x + 3,
                    top: at.top + 38,
                    width: g.node.width - 6,
                    height: 24,
                  }
              : {
                  left: g.resultX + 8,
                  top: at.y - 19,
                  maxWidth: g.width - g.resultX - 8,
                  height: 38,
                }
          }
        >
          {waits ? (
            <>
              <button
                type="button"
                onClick={onSee}
                className={cn(
                  "automations-waiting flex h-full max-w-full cursor-pointer items-center gap-2 rounded-lg pr-2.5 pl-3 text-left text-[15px] font-medium",
                  g.rail && "w-full",
                )}
              >
                <span className="min-w-0 leading-[1.2]">
                  {waitingLine(rule.key, rule.waiting)}
                </span>
                <ChevronRight
                  aria-hidden
                  className="ml-auto size-[15px] shrink-0"
                  strokeWidth={2.4}
                  style={{ color: "var(--auto-hot)" }}
                />
              </button>
              {!g.rail && !g.tight && rule.doneToday > 0 && (
                <span
                  className="ml-3 text-[14.5px] whitespace-nowrap"
                  style={{ color: "var(--auto-soft)" }}
                >
                  {rule.doneToday} {rule.key === "quiet" ? "closed" : "emailed"}
                </span>
              )}
            </>
          ) : (
            <span
              className="min-w-0 truncate px-3 text-[14.5px] leading-tight"
              style={{ color: "var(--auto-soft)" }}
            >
              {rule.last?.text ?? IDLE_LINE[rule.key]}
              {rule.last && (
                <span className="ml-2" style={{ color: "var(--auto-low)" }}>
                  {shortWhen(rule.last.at)}
                </span>
              )}
            </span>
          )}
        </div>
      )}
    </li>
  );
}

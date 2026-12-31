"use client";

import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CARD_LOOK,
  IDLE_LINE,
  RULE_COPY,
  cardLine,
} from "../config/automation-copy";
import type { Automation } from "../types/automations.type";
import { shortWhen } from "../utils/dates";

/**
 * One automation on the board: what it's called, whether it needs
 * somebody, the latest line about it, and how much of its work is done.
 * Pressing the card opens its settings; "Needs you" and the line under it
 * open what's waiting.
 */
export function AutomationCard({
  rule,
  lit,
  style,
  onEdit,
  onSee,
  onHover,
}: {
  rule: Automation;
  /** The light is on it: its card fills with its colour. */
  lit: boolean;
  style: React.CSSProperties;
  /** Not given to somebody who can't change it. */
  onEdit?: () => void;
  onSee: () => void;
  onHover: (over: boolean) => void;
}) {
  const { name } = RULE_COPY[rule.key];
  const { Icon, tone } = CARD_LOOK[rule.key];
  const on = rule.mode !== "off";
  const waits = on && rule.waiting > 0;
  const press = onEdit ?? (waits ? onSee : undefined);

  const done = rule.done.today || rule.done.week;
  const total = Math.max(1, done + rule.waiting);
  // The reason is in the history.
  const last = rule.last?.text.split(", because")[0] ?? IDLE_LINE[rule.key];

  const label = (
    <>
      <Icon aria-hidden className="size-[18px] shrink-0" />
      {name}
    </>
  );

  return (
    <li
      data-rule={rule.key}
      className={cn(
        "automations-card absolute flex flex-col rounded-[14px] border px-[13px] pt-3 pb-[11px]",
        `automations-${tone}`,
        !on && "is-off border-dashed",
        lit && "is-lit",
        press && "can-press",
      )}
      style={style}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
    >
      <div className="flex items-center justify-between gap-2">
        {press ? (
          // Its ::after covers the card, so the whole of it can be pressed.
          <button
            type="button"
            onClick={press}
            className="automations-tag cursor-pointer outline-none after:absolute after:inset-0 after:rounded-[14px] after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-primary"
          >
            {label}
          </button>
        ) : (
          <span className="automations-tag">{label}</span>
        )}
        {waits ? (
          // The line under it does the same, so this one's for the mouse.
          <button
            type="button"
            tabIndex={-1}
            aria-hidden
            onClick={onSee}
            className="automations-chip needs z-1 cursor-pointer"
          >
            Needs you
          </button>
        ) : (
          <span className={cn("automations-chip", on ? "on" : "off")}>
            {on ? "On" : "Off"}
          </span>
        )}
      </div>

      {on && (
        <>
          <div className="mt-2.5 flex min-w-0 gap-[7px] text-[14.5px] leading-[1.35] whitespace-nowrap">
            {waits ? (
              <button
                type="button"
                onClick={onSee}
                title={cardLine(rule)}
                className="relative z-1 flex min-w-0 cursor-pointer items-center gap-1.5 text-left text-[14.5px] font-medium underline-offset-[3px] before:absolute before:-inset-x-1.5 before:-inset-y-2 before:content-[''] hover:underline"
              >
                <span className="truncate">{cardLine(rule)}</span>
                <ChevronRight
                  aria-hidden
                  className="size-4 shrink-0"
                  strokeWidth={2.4}
                  style={{ color: "var(--card-ask)" }}
                />
              </button>
            ) : (
              <>
                <span className="truncate" title={last}>
                  {last}
                </span>
                {rule.last && (
                  <span
                    className="shrink-0"
                    style={{ color: "var(--card-low)" }}
                  >
                    {shortWhen(rule.last.at)}
                  </span>
                )}
              </>
            )}
          </div>

          <div className="mt-auto">
            <div
              role="progressbar"
              aria-label={`${name}, done so far`}
              aria-valuemin={0}
              aria-valuenow={done}
              aria-valuemax={total}
              className="automations-bar"
            >
              <i style={{ width: `${Math.round((done / total) * 100)}%` }} />
            </div>
            <div
              className="mt-[7px] flex justify-between gap-3 text-[14px] leading-[17px] whitespace-nowrap tabular-nums"
              style={{ color: "var(--card-low)" }}
            >
              <span>
                {waits ? `${rule.waiting} waiting` : "Nothing waiting"}
              </span>
              <span>
                {done} done {rule.done.today ? "today" : "this week"}
              </span>
            </div>
          </div>
        </>
      )}
    </li>
  );
}

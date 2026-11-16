"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { cn } from "@/lib/utils";
import { useFormatMoney } from "@/shared/utils/format-money";
import { LOST_REASONS, ON_HOLD_REASONS } from "../config/pipeline-labels";
import type {
  LostReason,
  OnHoldReason,
  StageType,
} from "../types/pipeline.type";
import { addDays, lagosToday } from "../utils/follow-up-dates";
import { DayPickerButton } from "./day-picker-button";

export type MoveTarget = {
  id: string;
  name: string;
  type: StageType;
  /** Set when the move may take the deal to another pipeline. */
  pipelineId?: string;
};

export type MoveDetails = {
  nextFollowUpOn?: string | null;
  onHoldReason?: OnHoldReason | null;
  lostReason?: LostReason | null;
  lostNote?: string | null;
  /** On hold only: logged as a note after the move. */
  note?: string | null;
};

type Props = {
  open: boolean;
  target: MoveTarget | null;
  deal: {
    customerName: string;
    title: string;
    valueMinor: number;
    currency: string;
  } | null;
  /** In place of one deal's line, for a move of several ("3 deals"). */
  description?: string;
  /** A move into an open stage with no default follow-up needs a date. */
  needsDate?: boolean;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: (details: MoveDetails) => void;
};

/**
 * What a move can't happen without: why it's on hold, why it was lost,
 * or when to follow up. Won, and open stages with a default, never open
 * this — they move on the drop.
 */
export function MoveDialog(props: Props) {
  const { open, target, deal, description, onCancel } = props;
  if (!target || (!deal && !description)) return null;
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-[520px] bg-background p-0">
        {/* Keyed so each opening starts fresh, not with the last deal's
            answers. */}
        {open && (
          <MoveForm
            key={`${target.id}:${deal?.title ?? description}`}
            {...props}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function MoveForm({
  target,
  deal,
  description,
  needsDate,
  isSubmitting,
  onCancel,
  onConfirm,
}: Props) {
  const { wholeFromMinor } = useFormatMoney();
  const today = lagosToday();
  const isHold = target!.type === "on_hold";
  const isLost = target!.type === "lost";
  const [holdReason, setHoldReason] = useState<OnHoldReason>("price");
  const [lostReason, setLostReason] = useState<LostReason | null>(null);
  const [day, setDay] = useState<string | null>(() =>
    isHold ? addDays(today, 3) : null,
  );
  const [dayTouched, setDayTouched] = useState(false);
  const [note, setNote] = useState("");

  const pickReason = (reason: OnHoldReason) => {
    setHoldReason(reason);
    // The reason suggests the date until the person picks one themselves.
    if (!dayTouched) {
      const days = ON_HOLD_REASONS.find((r) => r.value === reason)?.days ?? 7;
      setDay(addDays(today, days));
    }
  };

  const canSubmit = isLost ? !!lostReason : isHold || needsDate ? !!day : true;

  const submit = () => {
    if (!canSubmit) return;
    if (isLost) {
      onConfirm({ lostReason, lostNote: note.trim() || null });
    } else if (isHold) {
      onConfirm({
        onHoldReason: holdReason,
        nextFollowUpOn: day,
        note: note.trim() || null,
      });
    } else {
      onConfirm({ nextFollowUpOn: day });
    }
  };

  return (
    <>
      <DialogHeader className="px-6 pt-5">
        <DialogTitle>
          {isLost ? "Mark as lost" : `Move to ${target!.name}`}
        </DialogTitle>
        <DialogDescription>
          {deal
            ? `${deal.customerName} · ${deal.title} · ${wholeFromMinor(deal.valueMinor, deal.currency)}`
            : description}
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-[18px] px-6 pb-5">
        {isHold && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium">
              Why is it on hold?
            </legend>
            <div className="overflow-hidden rounded-[10px] border">
              {ON_HOLD_REASONS.map((r, i) => {
                const checked = holdReason === r.value;
                return (
                  <label
                    key={r.value}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 px-3.5 py-[11px]",
                      i > 0 && "border-t",
                      checked && "bg-primary/10",
                    )}
                  >
                    <input
                      type="radio"
                      name="hold-reason"
                      checked={checked}
                      onChange={() => pickReason(r.value)}
                      className="size-4 accent-[var(--primary)]"
                    />
                    <span
                      className={cn(
                        "flex-1 text-sm",
                        checked && "font-semibold text-primary",
                      )}
                    >
                      {r.label}
                    </span>
                    <span
                      className={cn(
                        "text-[13.5px]",
                        checked ? "text-primary" : "text-muted-foreground",
                      )}
                    >
                      {r.days} days
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {isLost && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium">
              Why was it lost?
            </legend>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {LOST_REASONS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  aria-pressed={lostReason === r.value}
                  onClick={() => setLostReason(r.value)}
                  className={cn(
                    "h-10 rounded-lg border px-3 text-left text-sm transition-colors",
                    lostReason === r.value
                      ? "border-primary bg-primary/10 font-semibold text-primary"
                      : "hover:bg-muted",
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {(isHold || needsDate) && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="move-date">Next follow-up</Label>
            <div className="flex flex-wrap items-center gap-2">
              <DayPickerButton
                id="move-date"
                value={day}
                onChange={(d) => {
                  setDay(d);
                  setDayTouched(true);
                }}
              />
              {isHold && (
                <span className="text-[13.5px] text-muted-foreground">
                  From the reason. Change it if they gave you a date.
                </span>
              )}
            </div>
          </div>
        )}

        {(isHold || isLost) && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="move-note">
              Note{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <Textarea
              id="move-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isLost
                  ? "What happened, for next time"
                  : "Anything the next person should know"
              }
            />
          </div>
        )}
      </div>

      <DialogFooter className="border-t bg-muted/60 px-6 py-3.5">
        <Button variant="clean" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button onClick={submit} disabled={!canSubmit} isLoading={isSubmitting}>
          {isLost ? "Mark as lost" : `Move to ${target!.name}`}
        </Button>
      </DialogFooter>
    </>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, ChevronDown } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { cn } from "@/lib/utils";
import { useFollowUpActions } from "../hooks/use-pipeline";
import type { DealDetail } from "../types/pipeline.type";
import {
  addDays,
  followUpState,
  lagosToday,
  snoozeChoices,
} from "../utils/follow-up-dates";
import { DayPickerButton } from "./day-picker-button";
import { afterSaleDone } from "../utils/after-sale";

type Props = {
  dealId: string;
  followUp: NonNullable<DealDetail["nextFollowUp"]>;
  /** Open and on-hold deals always need a next step. */
  needsNext: boolean;
  disabled?: boolean;
  /** A won deal's customer: ticking off offers a new deal for them. */
  afterSale?: { id: string; name: string } | null;
};

export function NextFollowUp({
  dealId,
  followUp,
  needsNext,
  disabled,
  afterSale,
}: Props) {
  const router = useRouter();
  const { complete, snooze } = useFollowUpActions(dealId);
  const [asking, setAsking] = useState(false);
  const [pickingDate, setPickingDate] = useState(false);
  const state = followUpState(followUp.dueAt);

  const tickOff = () => {
    if (needsNext) setAsking(true);
    else
      complete.mutate(
        { activityId: followUp.id },
        {
          onSuccess: () =>
            afterSale && afterSaleDone(afterSale, (href) => router.push(href)),
        },
      );
  };

  return (
    <div className="flex flex-wrap items-center gap-3.5 rounded-[10px] border bg-muted px-4 py-3.5">
      <span
        className={cn(
          "inline-flex size-[34px] shrink-0 items-center justify-center rounded-full border bg-background",
          state?.kind === "overdue" ? "text-destructive" : "text-primary",
        )}
      >
        <CalendarDays className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-[1_1_240px]">
        <div className="text-[12.5px] text-muted-foreground">
          Next follow-up ·{" "}
          <span
            className={cn(
              state?.kind === "overdue" && "font-semibold text-destructive",
              state?.kind === "today" && "font-semibold text-foreground",
            )}
          >
            {state?.label}
          </span>
          {followUp.assignee && ` · ${followUp.assignee.name}`}
        </div>
        <div className="mt-px text-[14.5px] font-semibold">
          {followUp.body || "Follow up"}
        </div>
      </div>
      {!disabled && (
        <div className="flex gap-2">
          <Button variant="outline" onClick={tickOff}>
            <Check />
            Done
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" isLoading={snooze.isPending}>
                Snooze
                <ChevronDown className="text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {snoozeChoices().map((c) => (
                <DropdownMenuItem
                  key={c.label}
                  onSelect={() =>
                    snooze.mutate({ activityId: followUp.id, dueOn: c.day })
                  }
                >
                  {c.label}
                </DropdownMenuItem>
              ))}
              <DropdownMenuItem onSelect={() => setPickingDate(true)}>
                Pick a date…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      <PickDateDialog
        open={pickingDate}
        title="Snooze until"
        onCancel={() => setPickingDate(false)}
        onPick={(day) => {
          setPickingDate(false);
          snooze.mutate({ activityId: followUp.id, dueOn: day });
        }}
      />

      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="max-w-[460px] bg-background">
          {asking && (
            <WhatsNext
              isSubmitting={complete.isPending}
              onCancel={() => setAsking(false)}
              onDone={(next) =>
                complete.mutate(
                  { activityId: followUp.id, next },
                  { onSuccess: () => setAsking(false) },
                )
              }
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Ticking a follow-up off asks for the next step in the same breath. */
export function WhatsNext({
  isSubmitting,
  onCancel,
  onDone,
}: {
  isSubmitting: boolean;
  onCancel: () => void;
  onDone: (next: { dueOn: string; body: string | null }) => void;
}) {
  const today = lagosToday();
  const [day, setDay] = useState(addDays(today, 3));
  const [body, setBody] = useState("");

  return (
    <>
      <DialogHeader>
        <DialogTitle>Done. What&apos;s next?</DialogTitle>
        <DialogDescription>
          An open deal always has a next step, so nobody has to remember it.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="next-body">Next step</Label>
          <Input
            id="next-body"
            autoFocus
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Call to check they got the samples"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">When</span>
          <div className="flex flex-wrap gap-1.5">
            {snoozeChoices(today).map((c) => (
              <button
                key={c.label}
                type="button"
                aria-pressed={day === c.day}
                onClick={() => setDay(c.day)}
                className={cn(
                  "h-9 rounded-lg border px-3 text-[13px] transition-colors",
                  day === c.day
                    ? "border-primary bg-primary/10 font-semibold text-primary"
                    : "font-medium hover:bg-muted",
                )}
              >
                {c.label}
              </button>
            ))}
            <DayPickerButton value={day} onChange={setDay} className="h-9" />
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="clean" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          onClick={() => onDone({ dueOn: day, body: body.trim() || null })}
          isLoading={isSubmitting}
        >
          Save
        </Button>
      </DialogFooter>
    </>
  );
}

export function PickDateDialog({
  open,
  title,
  onCancel,
  onPick,
}: {
  open: boolean;
  title: string;
  onCancel: () => void;
  onPick: (day: string) => void;
}) {
  const [day, setDay] = useState<string | null>(null);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-[360px] bg-background">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <DayPickerButton value={day} onChange={setDay} />
        <DialogFooter>
          <Button variant="clean" onClick={onCancel}>
            Cancel
          </Button>
          <Button disabled={!day} onClick={() => day && onPick(day)}>
            Snooze
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

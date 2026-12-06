"use client";

import { useState } from "react";
import { format, parseISO, isValid } from "date-fns";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { SectionHeading } from "@/shared/ui/section-heading";

type Props = {
  scheduledAt: string | null;
  isScheduled: boolean;
  onSchedule: (iso: string) => Promise<void>;
  onUnschedule: () => Promise<void>;
  isPending: boolean;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Tomorrow at 9am, in the browser's time, as the date and time inputs want. */
function defaultSlot() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return {
    day: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: "09:00",
  };
}

/**
 * Pick a day and time to send. Times are the browser's own, which for a
 * merchant is their local time; the backend stores the moment.
 */
export function ScheduleCampaign({
  scheduledAt,
  isScheduled,
  onSchedule,
  onUnschedule,
  isPending,
}: Props) {
  const [{ day, time }, setSlot] = useState(defaultSlot);
  const [error, setError] = useState<string | null>(null);

  const when = scheduledAt ? parseISO(scheduledAt) : null;

  if (isScheduled && when && isValid(when)) {
    return (
      <div className="rounded-lg border p-5 space-y-3">
        <SectionHeading>Schedule</SectionHeading>
        <p className="text-sm">
          Sends on{" "}
          <span className="font-medium">
            {format(when, "EEEE d MMMM yyyy 'at' h:mm a")}
          </span>
          .
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={onUnschedule}
          disabled={isPending}
          isLoading={isPending}
        >
          Unschedule
        </Button>
      </div>
    );
  }

  const handleSchedule = async () => {
    setError(null);
    const at = new Date(`${day}T${time}`);
    if (!isValid(at)) {
      setError("Pick a day and a time.");
      return;
    }
    if (at.getTime() <= Date.now()) {
      setError("Pick a time in the future.");
      return;
    }
    await onSchedule(at.toISOString());
  };

  return (
    <div className="rounded-lg border p-5 space-y-4">
      <SectionHeading>Schedule</SectionHeading>
      <p className="text-sm text-muted-foreground">
        Send it later. You can unschedule it until then.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1.5">
          <Label htmlFor="campaign-schedule-day" className="text-xs">
            Day
          </Label>
          <Input
            id="campaign-schedule-day"
            type="date"
            value={day}
            onChange={(e) => setSlot((s) => ({ ...s, day: e.target.value }))}
            className="w-44"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="campaign-schedule-time" className="text-xs">
            Time
          </Label>
          <Input
            id="campaign-schedule-time"
            type="time"
            value={time}
            onChange={(e) => setSlot((s) => ({ ...s, time: e.target.value }))}
            className="w-32"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={handleSchedule}
          disabled={isPending || !day || !time}
          isLoading={isPending}
        >
          Schedule
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

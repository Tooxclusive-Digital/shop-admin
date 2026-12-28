"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { format } from "date-fns";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Label } from "@/shared/ui/label";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import { FormSheet } from "@/shared/ui/form-sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  useAppointmentAvailability,
  useRescheduleAppointment,
} from "../hooks/use-appointments";
import type { Appointment } from "../types/appointment.type";

type Props = {
  open: boolean;
  onClose: () => void;
  appointment: Appointment;
  storeId: string;
};

/**
 * Move an appointment to a new time.
 *
 * Slots come from the same availability the booking flow uses, so
 * working hours, closures and buffers are honoured rather than
 * re-implemented. The override exists because merchants do squeeze
 * people in — without it they would cancel and rebook, losing the
 * deposit trail.
 */
export function RescheduleAppointmentSheet({
  open,
  onClose,
  appointment,
  storeId,
}: Props) {
  const { data: session } = useSession();
  const [date, setDate] = useState("");
  const [choice, setChoice] = useState("");
  const [force, setForce] = useState(false);

  const { slots, isLoading: slotsLoading } = useAppointmentAvailability(
    session,
    { storeId, serviceId: appointment.serviceId, date: date || null },
  );

  const reschedule = useRescheduleAppointment(appointment.id);
  const [isPending, setIsPending] = useState(false);

  const saved = useDone();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const [startAt, resourceId] = choice.split("|");
    if (!startAt) return;
    setIsPending(true);
    try {
      const moved = await reschedule({
        startAt,
        resourceId: resourceId || undefined,
        force,
      });
      if (moved) saved.show(onClose);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <FormSheet
      open={open}
      onClose={() => {
        saved.clear();
        onClose();
      }}
      title="Reschedule appointment"
      description={`Currently ${format(new Date(appointment.startAt), "EEE d MMM, HH:mm")}`}
      onSubmit={submit}
      isSubmitting={isPending}
      busyLabel="Rescheduling"
      doneLabel="Rescheduled"
      isDone={saved.isDone}
      submitLabel="Reschedule"
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="date">New date</Label>
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              // The chosen slot belongs to the old date, so it cannot
              // survive a date change.
              setChoice("");
            }}
            min={new Date().toISOString().slice(0, 10)}
            disabled={isPending}
          />
        </div>

        {date ? (
          <div className="space-y-1.5">
            <Label>New time</Label>
            {slotsLoading ? (
              <p className="text-sm text-muted-foreground">Loading times…</p>
            ) : slots.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No times available on this date.
              </p>
            ) : (
              <Select value={choice} onValueChange={setChoice}>
                <SelectTrigger disabled={isPending}>
                  <SelectValue placeholder="Select a time" />
                </SelectTrigger>
                <SelectContent>
                  {slots.map((slot) => (
                    <SelectItem
                      key={`${slot.startAt}|${slot.resourceId}`}
                      value={`${slot.startAt}|${slot.resourceId}`}
                    >
                      {new Intl.DateTimeFormat("en-GB", {
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(slot.startAt))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        ) : null}

        <label className="flex items-start gap-2 text-sm">
          <Checkbox
            checked={force}
            onCheckedChange={(v) => setForce(v === true)}
            className="mt-0.5"
          />
          <span className="text-muted-foreground">
            Allow a time outside my usual availability
          </span>
        </label>

        <p className="text-xs text-muted-foreground">
          The client is emailed the new time, and their calendar invite is
          updated automatically.
        </p>
      </div>
    </FormSheet>
  );
}

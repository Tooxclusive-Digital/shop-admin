"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { format, isBefore, startOfDay } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/shared/ui/dialog";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Input } from "@/shared/ui/input";
import { Trash2 } from "lucide-react";
import {
  useDateOverrides,
  useCreateDateOverride,
  useDeleteDateOverride,
} from "@/features/booking/resources/hooks/use-availability";
import type { WeeklyHoursSlot } from "@/features/booking/resources/types/resource.type";
import type { ScheduleEvent } from "../types/schedule-event.type";

type Props = {
  open: boolean;
  onClose: () => void;
  date: Date | null;
  resourceId: string | null;
  weeklyHours: WeeklyHoursSlot[];
  events: ScheduleEvent[];
  onViewEvent: (appointmentId: string) => void;
};

function statusVariant(status: string) {
  if (status === "cancelled" || status === "no_show")
    return "destructive" as const;
  if (status === "confirmed") return "default" as const;
  return "secondary" as const;
}

export function DayDetailDialog({
  open,
  onClose,
  date,
  resourceId,
  weeklyHours,
  events,
  onViewEvent,
}: Props) {
  const { data: session } = useSession();
  const { overrides } = useDateOverrides(session, resourceId);
  const createOverride = useCreateDateOverride(resourceId ?? "");
  const deleteOverride = useDeleteDateOverride(resourceId ?? "");
  const [customHoursOpen, setCustomHoursOpen] = useState(false);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const saved = useDone();

  if (!date) {
    return (
      <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
        <DialogContent className="sm:max-w-[440px] bg-card" />
      </Dialog>
    );
  }

  const dateStr = format(date, "yyyy-MM-dd");
  const override = overrides.find((o) => o.date === dateStr);
  const dayOfWeek = date.getDay();
  const defaultSlots = weeklyHours.filter(
    (s) => s.dayOfWeek === dayOfWeek && s.isActive,
  );
  const isOpenByDefault = defaultSlots.length > 0;

  const dayEvents = events
    .filter((e) => format(new Date(e.startAt), "yyyy-MM-dd") === dateStr)
    .sort((a, b) => a.startAt.localeCompare(b.startAt));

  // Effective state right now, accounting for both the override and the
  // default weekly hours — not just "is there an override," so the action
  // offered always matches what the day actually looks like.
  const isOpenNow = override ? !override.isClosed : isOpenByDefault;
  const isPastDay = isBefore(date, startOfDay(new Date()));

  const closeDay = async () => {
    setIsSubmitting(true);
    await createOverride({ date: dateStr, isClosed: true });
    setIsSubmitting(false);
  };

  const reopenDay = async () => {
    if (!override) return;
    setIsSubmitting(true);
    await deleteOverride(override.id);
    setIsSubmitting(false);
  };

  const saveCustomHours = async () => {
    setIsSubmitting(true);
    const done = await createOverride({
      date: dateStr,
      isClosed: false,
      startTime,
      endTime,
    });
    setIsSubmitting(false);
    if (done) saved.show(() => setCustomHoursOpen(false));
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="flex flex-col max-h-[85vh] p-0 gap-0 sm:max-w-[440px] bg-card">
        <DialogHeader className="px-4 pt-6 pb-4 border-b shrink-0">
          <DialogTitle>{format(date, "EEEE, d MMMM yyyy")}</DialogTitle>
          <DialogDescription>
            {override
              ? override.isClosed
                ? "Closed (override)"
                : `Open ${override.startTime?.slice(0, 5)} – ${override.endTime?.slice(0, 5)} (override)`
              : isOpenByDefault
                ? `Open ${defaultSlots[0].startTime.slice(0, 5)} – ${defaultSlots[defaultSlots.length - 1].endTime.slice(0, 5)}`
                : "Closed (no weekly hours set for this day)"}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0 px-4 py-4">
          <div className="space-y-6">
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Appointments</h3>
              {dayEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No appointments on this day.
                </p>
              ) : (
                <div className="space-y-2">
                  {dayEvents.map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() =>
                        e.appointmentId && onViewEvent(e.appointmentId)
                      }
                      className="flex w-full items-center justify-between rounded-lg border p-3 text-left text-sm hover:bg-muted/50"
                    >
                      <div>
                        <div className="font-medium">{e.title}</div>
                        <div className="text-xs text-muted-foreground tabular-nums">
                          {format(new Date(e.startAt), "HH:mm")} –{" "}
                          {format(new Date(e.endAt), "HH:mm")}
                        </div>
                      </div>
                      <Badge variant={statusVariant(e.status)}>
                        {e.status}
                      </Badge>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-lg border p-3">
              <h3 className="text-sm font-medium">Availability</h3>

              {isPastDay ? (
                <p className="text-sm text-muted-foreground">
                  This day has passed — availability can&apos;t be edited.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {isOpenNow ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={closeDay}
                          disabled={isSubmitting}
                        >
                          Close this day
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setCustomHoursOpen((v) => !v)}
                          disabled={isSubmitting}
                        >
                          Set custom hours
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setCustomHoursOpen((v) => !v)}
                        disabled={isSubmitting}
                      >
                        Open this day
                      </Button>
                    )}

                    {override && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={reopenDay}
                        disabled={isSubmitting}
                      >
                        <Trash2 className="size-4 mr-1" />
                        Remove override (use default hours)
                      </Button>
                    )}
                  </div>

                  {customHoursOpen && (
                    <div className="flex items-end gap-2 pt-2">
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">
                          From
                        </label>
                        <Input
                          type="time"
                          value={startTime}
                          onChange={(e) => setStartTime(e.target.value)}
                          disabled={isSubmitting}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">
                          Until
                        </label>
                        <Input
                          type="time"
                          value={endTime}
                          onChange={(e) => setEndTime(e.target.value)}
                          disabled={isSubmitting}
                        />
                      </div>
                      <Button
                        size="sm"
                        onClick={saveCustomHours}
                        disabled={isSubmitting}
                        doneLabel="Saved"
                        isDone={saved.isDone}
                      >
                        Save
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

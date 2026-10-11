"use client";

import type { Session } from "next-auth";
import { useAppointments } from "@/features/booking/appointments/hooks/use-appointments";
import type { Appointment } from "@/features/booking/appointments/types/appointment.type";
import type { ScheduleEvent } from "../types/schedule-event.type";

function appointmentToEvent(a: Appointment): ScheduleEvent {
  return {
    id: `appointment:${a.id}`,
    source: "appointment",
    title: a.guestName,
    startAt: a.startAt,
    endAt: a.endAt,
    status: a.status,
    appointmentId: a.id,
  };
}

// Events for the visible calendar range. Currently sources only our own
// appointments; a future Google Calendar sync would fetch external busy
// blocks here too and merge them into the same ScheduleEvent[] list —
// see schedule-event.type.ts for why the shape is source-agnostic.
export function useScheduleEvents(
  session: Session | null,
  storeId: string | null,
  range: { from: string; to: string },
  /** The staff member whose calendar it is; their bookings only. */
  resourceId?: string | null,
) {
  const { appointments, isLoading } = useAppointments(session, storeId, {
    from: range.from,
    to: range.to,
    resourceId: resourceId ?? undefined,
  });

  const events: ScheduleEvent[] = appointments.map(appointmentToEvent);

  return { events, isLoading };
}

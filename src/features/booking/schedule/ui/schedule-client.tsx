"use client";

import PageHeader from "@/shared/ui/page-header";
import { ScheduleCalendar } from "./schedule-calendar";
import { NewAppointmentButton } from "@/features/booking/appointments/ui/new-appointment-button";

export function ScheduleClient() {
  return (
    <>
      {/* Require approval and Location moved to Settings › Bookings, and
          each person's hours to their staff page: set once, they crowded
          the daily view. */}
      <PageHeader title="Schedule">
        <NewAppointmentButton />
      </PageHeader>
      <ScheduleCalendar />
    </>
  );
}

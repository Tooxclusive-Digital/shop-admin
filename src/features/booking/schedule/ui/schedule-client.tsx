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
      <PageHeader
        title="Schedule"
        description="Each person's hours, time off and appointments at a glance."
        tooltip="Pick a staff member to see their calendar. Their working hours and time off are set on their page under Services › Staff; whether you approve bookings, and your location, are in Settings › Bookings."
      >
        <NewAppointmentButton />
      </PageHeader>
      <ScheduleCalendar />
    </>
  );
}

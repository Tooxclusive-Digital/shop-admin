"use client";

import PageHeader from "@/shared/ui/page-header";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { ScheduleCalendar } from "./schedule-calendar";
import { MerchantApprovalToggle } from "./merchant-approval-toggle";
import { NewAppointmentButton } from "@/features/booking/appointments/ui/new-appointment-button";

export function ScheduleClient() {
  return (
    <>
      <PageHeader
        title="Schedule"
        description="Working hours, closures, and appointments at a glance."
      >
        <MerchantApprovalToggle />
        {/* Set once and rarely revisited, so it lives on its own page
            rather than taking a tab beside the daily views. */}
        <Button asChild variant="outline">
          <Link href="/bookings/location">Location</Link>
        </Button>
        <NewAppointmentButton />
      </PageHeader>
      <ScheduleCalendar />
    </>
  );
}

import PageHeader from "@/shared/ui/page-header";
import { ScheduleCalendar } from "@/features/booking/schedule/ui/schedule-calendar";
import { NewAppointmentButton } from "@/features/booking/appointments/ui/new-appointment-button";
import Link from "next/link";
import { Button } from "@/shared/ui/button";

const page = () => (
  <>
    <PageHeader
      title="Schedule"
      description="Working hours, closures, and appointments at a glance."
    >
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

export default page;

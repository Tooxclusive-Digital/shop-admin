import PageHeader from "@/shared/ui/page-header";
import { ScheduleCalendar } from "@/features/booking/schedule/ui/schedule-calendar";
import { NewAppointmentButton } from "@/features/booking/appointments/ui/new-appointment-button";

const page = () => (
  <>
    <PageHeader
      title="Schedule"
      description="Working hours, closures, and appointments at a glance."
    >
      <NewAppointmentButton />
    </PageHeader>
    <ScheduleCalendar />
  </>
);

export default page;

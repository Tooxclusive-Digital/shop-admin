import PageHeader from "@/shared/ui/page-header";
import { ScheduleCalendar } from "@/features/booking/schedule/ui/schedule-calendar";

const page = () => (
  <>
    <PageHeader
      title="Schedule"
      description="Working hours, closures, and appointments at a glance."
    />
    <ScheduleCalendar />
  </>
);

export default page;

import PageHeader from "@/shared/ui/page-header";
import { ResourcesTable } from "@/features/booking/resources/ui/resources-table";

const page = () => (
  <>
    <PageHeader
      title="Staff & Availability"
      description="Who performs your services, and when they're available for bookings."
    />
    <ResourcesTable />
  </>
);

export default page;

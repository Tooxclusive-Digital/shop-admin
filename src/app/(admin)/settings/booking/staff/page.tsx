import PageHeader from "@/shared/ui/page-header";
import { ResourcesTable } from "@/features/booking/resources/ui/resources-table";

const page = () => (
  <>
    <PageHeader
      title="Staff"
      description="Who performs your bookable services. Manage their working hours from Schedule."
    />
    <ResourcesTable />
  </>
);

export default page;

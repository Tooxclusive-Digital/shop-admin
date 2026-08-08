import PageHeader from "@/shared/ui/page-header";
import { ResourcesTable } from "@/features/booking/resources/ui/resources-table";
import { NewStaffMemberButton } from "@/features/booking/resources/ui/new-staff-member-button";

const page = () => (
  <>
    <PageHeader
      title="Staff"
      description="Who performs your bookable services. Manage their working hours from Schedule."
    >
      <NewStaffMemberButton />
    </PageHeader>
    <ResourcesTable />
  </>
);

export default page;

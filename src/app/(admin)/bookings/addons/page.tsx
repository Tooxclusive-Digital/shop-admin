import PageHeader from "@/shared/ui/page-header";
import { ServiceAddonsTable } from "@/features/booking/service-addons/ui/service-addons-table";

const page = () => (
  <>
    <PageHeader
      title="Add-ons"
      description="Optional charges guests can select on any booking, e.g. home service fee, transportation."
    />
    <ServiceAddonsTable />
  </>
);

export default page;

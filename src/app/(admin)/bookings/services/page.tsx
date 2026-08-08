import PageHeader from "@/shared/ui/page-header";
import { ServicesTable } from "@/features/booking/services/ui/services-table";

const page = () => (
  <>
    <PageHeader
      title="Services"
      description="The services customers can book from your storefront, with pricing, duration, and deposit rules."
    />
    <ServicesTable />
  </>
);

export default page;

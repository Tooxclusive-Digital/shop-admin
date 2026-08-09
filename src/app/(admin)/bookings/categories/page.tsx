import PageHeader from "@/shared/ui/page-header";
import { ServiceCategoriesTable } from "@/features/booking/service-categories/ui/service-categories-table";

const page = () => (
  <>
    <PageHeader
      title="Service Categories"
      description="Group related services together, e.g. Bridal, Editorial."
    />
    <ServiceCategoriesTable />
  </>
);

export default page;

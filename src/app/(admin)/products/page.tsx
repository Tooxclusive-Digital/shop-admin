import PageHeader from "@/shared/ui/page-header";
import { ProductTable } from "@/features/products/core/ui/product-table";
import { ProductTableActions } from "@/features/products/core/ui/product-table-actions";

const page = () => (
  <>
    <PageHeader
      title="Products"
      description="View and search through your catalog products."
      tooltip="Products are the items you sell. Click into one to manage variants, images, and links."
    >
      <ProductTableActions />
    </PageHeader>
    <ProductTable />
  </>
);

export default page;

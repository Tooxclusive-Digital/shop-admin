import PageHeader from "@/shared/ui/page-header";
import { ProductTable } from "@/features/products/core/ui/product-table";
import { ProductTableActions } from "@/features/products/core/ui/product-table-actions";

const page = () => (
  <>
    <PageHeader title="Products">
      <ProductTableActions />
    </PageHeader>
    <ProductTable />
  </>
);

export default page;

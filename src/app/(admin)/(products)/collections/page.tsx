import PageHeader from "@/shared/ui/page-header";
import { CategoriesClient } from "@/features/products/categories/ui/category-client";
import { NewCollectionButton } from "@/features/products/categories/ui/new-collection-button";

const page = () => (
  <>
    <PageHeader
      title="Collections"
      description="Organise your products into collections for easier browsing."
    >
      <NewCollectionButton />
    </PageHeader>
    <CategoriesClient />
  </>
);

export default page;

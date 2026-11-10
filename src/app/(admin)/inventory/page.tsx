import PageHeader from "@/shared/ui/page-header";
import { InventoryOverview } from "@/features/inventory/core/ui/inventory-overview";

const page = () => (
  <>
    <PageHeader title="Inventory" />
    <InventoryOverview />
  </>
);

export default page;

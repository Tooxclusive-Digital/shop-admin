import PageHeader from "@/shared/ui/page-header";
import { InventoryOverview } from "@/features/inventory/core/ui/inventory-overview";

const page = () => (
  <>
    <PageHeader
      title="Inventory"
      description="Track stock levels and availability across your store."
      tooltip="Inventory shows where your stock is, how it moves, and how much is available."
    />
    <InventoryOverview />
  </>
);

export default page;

import { InventoryLocationFormClient } from "@/features/settings/inventory/locations/ui/inventory-location-form-client";

type PageParams = { locationId: string };
type PageProps = {
  params: Promise<PageParams>;
};

const page = async ({ params }: PageProps) => {
  const { locationId } = await params;
  return <InventoryLocationFormClient locationId={locationId} />;
};

export default page;

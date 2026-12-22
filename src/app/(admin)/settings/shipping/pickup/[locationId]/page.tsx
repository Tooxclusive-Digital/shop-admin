import { PickupLocationFormClient } from "@/features/fulfillment/pickup/ui/pickup-location-form-client";

type PageProps = { params: Promise<{ locationId: string }> };

const page = async ({ params }: PageProps) => {
  const { locationId } = await params;
  return <PickupLocationFormClient locationId={locationId} />;
};

export default page;

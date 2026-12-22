import { ShippingOptionFormClient } from "@/features/fulfillment/shipping/options/ui/shipping-option-form-client";

type PageProps = { params: Promise<{ optionId: string }> };

const page = async ({ params }: PageProps) => {
  const { optionId } = await params;
  return <ShippingOptionFormClient optionId={optionId} />;
};

export default page;

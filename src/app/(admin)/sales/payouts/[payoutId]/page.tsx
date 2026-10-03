import { PayoutDetailClient } from "@/features/billing/payouts/ui/payout-detail-client";

type PageParams = { payoutId: string };
type PageProps = {
  params: Promise<PageParams>;
};

const page = async ({ params }: PageProps) => {
  const { payoutId } = await params;
  return <PayoutDetailClient payoutId={payoutId} />;
};

export default page;

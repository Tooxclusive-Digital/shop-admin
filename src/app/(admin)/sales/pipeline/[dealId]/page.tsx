import { DealPage } from "@/features/pipeline/ui/deal-page";

type PageParams = { dealId: string };
type PageProps = {
  params: Promise<PageParams>;
};

const page = async ({ params }: PageProps) => {
  const { dealId } = await params;
  return <DealPage dealId={dealId} />;
};

export default page;

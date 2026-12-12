import { StockCountClient } from "@/features/inventory/counts/ui/stock-count-client";

type PageParams = { countId: string };
type PageProps = {
  params: Promise<PageParams>;
};

const page = async ({ params }: PageProps) => {
  const { countId } = await params;
  return <StockCountClient countId={countId} />;
};

export default page;

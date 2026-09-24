import ProcessReturnClient from "@/features/orders/ui/process-return-client";

type PageParams = { orderId: string; returnId: string };
type PageProps = {
  params: Promise<PageParams>;
};

const page = async ({ params }: PageProps) => {
  const { returnId } = await params;
  return <ProcessReturnClient returnId={returnId} />;
};

export default page;

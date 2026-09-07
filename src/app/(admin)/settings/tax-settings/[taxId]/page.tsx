import { TaxFormClient } from "@/features/settings/tax-settings/ui/tax-form-client";

type PageParams = { taxId: string };
type PageProps = {
  params: Promise<PageParams>;
};

const page = async ({ params }: PageProps) => {
  const { taxId } = await params;
  return <TaxFormClient taxId={taxId} />;
};

export default page;

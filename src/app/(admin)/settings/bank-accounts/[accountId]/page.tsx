import { BankAccountFormClient } from "@/features/settings/bank-accounts/ui/bank-account-form-client";

type PageParams = { accountId: string };
type PageProps = {
  params: Promise<PageParams>;
};

const page = async ({ params }: PageProps) => {
  const { accountId } = await params;
  return <BankAccountFormClient accountId={accountId} />;
};

export default page;

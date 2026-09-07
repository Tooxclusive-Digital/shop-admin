import { ExpenseFormClient } from "@/features/expenses/ui/expense-form-client";

type PageParams = { expenseId: string };
type PageProps = {
  params: Promise<PageParams>;
};

const page = async ({ params }: PageProps) => {
  const { expenseId } = await params;
  return <ExpenseFormClient expenseId={expenseId} />;
};

export default page;

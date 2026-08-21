import { ReportDetail } from "@/features/reports/ui/report-detail";
import { PlanGate } from "@/features/subscription/ui/plan-gate";

const page = async ({
  params,
}: {
  params: Promise<{ reportKey: string }>;
}) => {
  const { reportKey } = await params;

  return (
    <PlanGate feature="revenueReports" featureName="Reports">
      <ReportDetail reportKey={reportKey} />
    </PlanGate>
  );
};

export default page;

import { Suspense } from "react";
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
      {/* ReportDetail reads ?from to decide where its back button goes,
          and useSearchParams needs a Suspense boundary above it or the
          whole route opts out of static rendering. */}
      <Suspense>
        <ReportDetail reportKey={reportKey} />
      </Suspense>
    </PlanGate>
  );
};

export default page;

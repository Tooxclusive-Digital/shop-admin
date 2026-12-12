import PageHeader from "@/shared/ui/page-header";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { ReviewsTable } from "@/features/products/reviews/ui/reviews-table";
import { ReviewEmailsButton } from "@/features/products/reviews/ui/review-emails-button";

const page = () => (
  <>
    <PageHeader title="Reviews">
      <ReviewEmailsButton />
    </PageHeader>
    <PlanGate feature="productReviews" featureName="Reviews">
      <ReviewsTable />
    </PlanGate>
  </>
);

export default page;

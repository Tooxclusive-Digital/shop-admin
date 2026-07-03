import PageHeader from "@/shared/ui/page-header";
import { PlanGate } from "@/features/subscription/ui/plan-gate";
import { ReviewsTable } from "@/features/products/reviews/ui/reviews-table";

const page = () => (
  <>
    <PageHeader
      title="Reviews"
      description="Moderate customer product reviews before they appear on your store."
    />
    <PlanGate feature="productReviews" featureName="Reviews">
      <ReviewsTable />
    </PlanGate>
  </>
);

export default page;

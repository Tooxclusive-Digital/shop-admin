import { CommerceAnalyticsClient } from "@/features/analytics/overview/ui/commerce-analytics-client";
import { OnboardingDashboardBanner } from "@/features/onboarding/ui/onboarding-dashboard-banner";
import { SubscriptionBanner } from "@/features/subscription/ui/subscription-banner";

const page = async () => {
  return (
    <>
      <SubscriptionBanner />
      <OnboardingDashboardBanner />
      <CommerceAnalyticsClient />
    </>
  );
};

export default page;

import { WebsiteOverviewClient } from "@/features/analytics/overview/ui/website-overview-client";
import { OnboardingDashboardBanner } from "@/features/onboarding/ui/onboarding-dashboard-banner";
import { SubscriptionBanner } from "@/features/subscription/ui/subscription-banner";
import { NudgeBanner } from "@/features/nudges/ui/nudge-banner";

const page = async () => {
  return (
    <>
      <SubscriptionBanner />
      <OnboardingDashboardBanner />
      <NudgeBanner />
      <WebsiteOverviewClient />
    </>
  );
};

export default page;

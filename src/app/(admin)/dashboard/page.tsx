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
      {/* Room for the Zuri button, which floats over the bottom-right
          corner of this page only (h-14, 56px). */}
      <div aria-hidden className="h-14" />
    </>
  );
};

export default page;

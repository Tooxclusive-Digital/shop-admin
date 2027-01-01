import { WebsiteOverviewClient } from "@/features/analytics/overview/ui/website-overview-client";
import { OnboardingGuide } from "@/features/onboarding/ui/onboarding-guide";
import { SubscriptionBanner } from "@/features/subscription/ui/subscription-banner";

const page = async () => {
  return (
    <>
      <SubscriptionBanner />
      <OnboardingGuide />
      <WebsiteOverviewClient />
    </>
  );
};

export default page;

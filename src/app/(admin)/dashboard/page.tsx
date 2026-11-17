import { WebsiteOverviewClient } from "@/features/analytics/overview/ui/website-overview-client";
import { OnboardingGuide } from "@/features/onboarding/ui/onboarding-guide";
import { SubscriptionBanner } from "@/features/subscription/ui/subscription-banner";
import { NudgeBanner } from "@/features/nudges/ui/nudge-banner";

const page = async () => {
  return (
    <>
      <SubscriptionBanner />
      <OnboardingGuide />
      <NudgeBanner />
      <WebsiteOverviewClient />
    </>
  );
};

export default page;

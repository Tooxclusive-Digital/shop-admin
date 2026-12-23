import { HolidaySnow } from "@/features/analytics/overview/ui/holiday-snow";
import { WebsiteOverviewClient } from "@/features/analytics/overview/ui/website-overview-client";
import { OnboardingGuide } from "@/features/onboarding/ui/onboarding-guide";
import { SubscriptionBanner } from "@/features/subscription/ui/subscription-banner";
import { NudgeBanner } from "@/features/nudges/ui/nudge-banner";

const page = async () => {
  return (
    <>
      {/* Fixed to the window, so it stays outside the snow's own layer. */}
      <OnboardingGuide />
      <div className="relative isolate">
        <HolidaySnow />
        <SubscriptionBanner />
        <NudgeBanner />
        <WebsiteOverviewClient />
      </div>
    </>
  );
};

export default page;

import { redirect } from "next/navigation";

import AdminSidebar from "@/features/admin-nav/ui/admin-sidebar";
import { AdminMain } from "@/features/admin-nav/ui/admin-main";
import { AdminTopNav } from "@/features/admin-nav/ui/admin-top-nav";
import ScrollToTop from "@/shared/ui/scroll-to-top";
import { MobileAppNav } from "@/features/admin-nav/ui/mobile-app-nav";
import { getServerAuthSession } from "@/lib/auth/auth-options";
import { SessionWatch } from "@/lib/auth/session-watch";
import { SubscriptionGate } from "@/features/subscription/ui/subscription-gate";
import { SupportAccessBanner } from "@/features/support-access/ui/support-access-banner";
import { TourPlayer } from "@/features/tours/ui/tour-player";
import { ToursDialog } from "@/features/tours/ui/tours-dialog";
import { AssistantPanelProvider } from "@/features/assistant/panel/assistant-panel-provider";
import { AssistantPanel } from "@/features/assistant/panel/assistant-panel";
import { RecentPagesRecorder } from "@/features/admin-nav/hooks/use-recent-pages";

const Layout = async ({ children }: { children: React.ReactNode }) => {
  const session = await getServerAuthSession();

  if (!session) {
    redirect("/");
  }

  return (
    <AssistantPanelProvider>
      <div className="min-h-screen bg-card">
        <SessionWatch />
        {/* For Recent in the top bar search. */}
        <RecentPagesRecorder />
        <AdminTopNav />
        <AdminSidebar />

        <AdminMain>
          <main className="min-h-[calc(100vh-44px)]">
            <ScrollToTop />

            {/* Above the page content and outside SubscriptionGate: a
              merchant whose subscription has lapsed still needs to see
              that someone is in their account, and still needs the
              button that ends it. */}
            <SupportAccessBanner />

            {/* 22px above every page's content, under the top bar, and a
              normal margin at its foot. Below md the foot also clears
              the fixed tab bar (about 62px), which only shows there.
              Pages sized to the window (Pipeline, Sales, AI Assistant)
              subtract this padding, so change them with it. */}
            <div className="px-3 pt-[22px] pb-20 sm:px-5 md:pb-6">
              <div>
                <SubscriptionGate>{children}</SubscriptionGate>
              </div>
            </div>

            <MobileAppNav />
          </main>
        </AdminMain>

        {/* The AI Assistant beside every page (⌘J). */}
        <AssistantPanel />

        <TourPlayer />
        <ToursDialog />
      </div>
    </AssistantPanelProvider>
  );
};

export default Layout;

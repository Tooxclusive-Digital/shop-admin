import { redirect } from "next/navigation";

import AdminSidebar from "@/features/admin-nav/ui/admin-sidebar";
import { AdminMain } from "@/features/admin-nav/ui/admin-main";
import { AdminTopNav } from "@/features/admin-nav/ui/admin-top-nav";
import ScrollToTop from "@/shared/ui/scroll-to-top";
import { MobileAppNav } from "@/features/admin-nav/ui/mobile-app-nav";
import { getServerAuthSession } from "@/lib/auth/auth-options";
import { SubscriptionGate } from "@/features/subscription/ui/subscription-gate";
import { SupportAccessBanner } from "@/features/support-access/ui/support-access-banner";
import { DemoBar } from "@/features/demo/ui/demo-bar";
import { DemoTourPlayer } from "@/features/demo/tours/ui/demo-tour-player";
import { ToursDialog } from "@/features/demo/tours/ui/tours-dialog";
import { ZuriPanelProvider } from "@/features/zuri/context/zuri-panel-provider";
import { ZuriFab } from "@/features/zuri/ui/zuri-fab";
import { ZuriPanel } from "@/features/zuri/ui/zuri-panel";

const Layout = async ({ children }: { children: React.ReactNode }) => {
  const session = await getServerAuthSession();

  if (!session) {
    redirect("/");
  }

  return (
    <ZuriPanelProvider>
      <div className="min-h-screen bg-card">
        <AdminTopNav />
        <AdminSidebar />

        <AdminMain>
          <main className="min-h-[calc(100vh-44px)]">
            <ScrollToTop />

            {/* Above the page content and outside SubscriptionGate: a
                merchant whose subscription has lapsed still needs to see
                that someone is in their account, and still needs the
                button that ends it. */}
            <DemoBar />
            <SupportAccessBanner />

            {/* 22px above every page's content, under the top bar, and a
                normal margin at its foot. Below md the foot also clears
                the fixed tab bar (about 62px), which only shows there.
                The Zuri button appears on Overview alone, so that page
                reserves its own room for it rather than every page
                carrying it. Pages sized to the window (Pipeline, Sales)
                subtract this padding, so change them with it. */}
            <div className="px-3 pt-[22px] pb-20 sm:px-5 md:pb-6">
              <div>
                <SubscriptionGate>{children}</SubscriptionGate>
              </div>
            </div>

            <MobileAppNav />
          </main>
        </AdminMain>

        <ZuriFab />
        <ZuriPanel />
        <DemoTourPlayer />
        <ToursDialog />
      </div>
    </ZuriPanelProvider>
  );
};

export default Layout;

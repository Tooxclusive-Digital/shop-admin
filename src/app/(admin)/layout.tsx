import { redirect } from "next/navigation";

import AdminSidebar from "@/features/admin-nav/ui/admin-sidebar";
import { AdminMain } from "@/features/admin-nav/ui/admin-main";
import { AdminTopNav } from "@/features/admin-nav/ui/admin-top-nav";
import ScrollToTop from "@/shared/ui/scroll-to-top";
import { MobileAppNav } from "@/features/admin-nav/ui/mobile-app-nav";
import { getServerAuthSession } from "@/lib/auth/auth-options";
import { SubscriptionGate } from "@/features/subscription/ui/subscription-gate";
import { SupportAccessBanner } from "@/features/support-access/ui/support-access-banner";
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
      <div className="min-h-screen bg-white">
        <AdminTopNav />
        <AdminSidebar />

        <AdminMain>
          <main className="min-h-[calc(100vh-58px)]">
            <ScrollToTop />

            {/* Above the page content and outside SubscriptionGate: a
                merchant whose subscription has lapsed still needs to see
                that someone is in their account, and still needs the
                button that ends it. */}
            <SupportAccessBanner />

            {/* Bottom padding clears the floating chrome rather than
                letting it overlap the end of a page.
                Mobile: the tab bar plus the FAB at bottom-20 (80px) and
                h-14 (56px). Desktop: no tab bar, but the FAB still sits
                at bottom-6 with the same height — sm:pb-10 (40px) was
                half what it needs, so anything at the foot of a page sat
                underneath it. */}
            <div className="px-3 py-3 pb-40 sm:px-5 sm:pb-28">
              <div>
                <SubscriptionGate>{children}</SubscriptionGate>
              </div>
            </div>

            <MobileAppNav />
          </main>
        </AdminMain>

        <ZuriFab />
        <ZuriPanel />
      </div>
    </ZuriPanelProvider>
  );
};

export default Layout;

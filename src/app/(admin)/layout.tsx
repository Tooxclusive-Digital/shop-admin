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
      <div className="min-h-screen bg-card">
        <AdminTopNav />
        <AdminSidebar />

        <AdminMain>
          <main className="min-h-[calc(100vh-50px)]">
            <ScrollToTop />

            {/* Above the page content and outside SubscriptionGate: a
                merchant whose subscription has lapsed still needs to see
                that someone is in their account, and still needs the
                button that ends it. */}
            <SupportAccessBanner />

            {/* Bottom padding clears the Zuri button, and no more: the
                last thing on a page ends just above it.
                Below md: the button sits on the tab bar at bottom-20
                (80px) and is h-14 (56px), so 136px plus a small gap.
                From md: bottom-6 (24px) plus 56px. The breakpoint is md,
                where the button moves, not sm. */}
            <div className="px-3 py-3 pb-36 sm:px-5 md:pb-20">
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

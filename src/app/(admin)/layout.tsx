import { redirect } from "next/navigation";

import AdminSidebar from "@/features/admin-nav/ui/admin-sidebar";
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

        <div className="pt-20 w-full md:ml-[255px] md:w-[calc(100%-255px)]">
          <main className="min-h-[calc(100vh-5rem)]">
            <ScrollToTop />

            {/* Above the page content and outside SubscriptionGate: a
                merchant whose subscription has lapsed still needs to see
                that someone is in their account, and still needs the
                button that ends it. */}
            <SupportAccessBanner />

            <div className="px-3 py-3 pb-20 sm:px-5 sm:pb-10">
              <div>
                <SubscriptionGate>{children}</SubscriptionGate>
              </div>
            </div>

            <MobileAppNav />
          </main>
        </div>

        <ZuriFab />
        <ZuriPanel />
      </div>
    </ZuriPanelProvider>
  );
};

export default Layout;

// features/admin-nav/ui/admin-top-nav.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Mail } from "lucide-react";
import { useSession } from "next-auth/react";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { usePathname } from "next/navigation";
import { FaCog } from "react-icons/fa";
import { UserMenu } from "./user-menu";
import { StoreSwitcher } from "./store-select";
import { GlobalSearch } from "./global-search";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";
import { useNewContactEmailCount } from "@/features/contact-emails/hooks/use-contact-emails";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { ZuriPanel } from "@/features/zuri/ui/zuri-panel";
import { useGetNudges } from "@/features/nudges/hooks/use-nudges";

export function AdminTopNav() {
  const axios = useAxiosAuth();
  const pathname = usePathname();
  const { data: session } = useSession();
  const { activeStoreId, setActiveStoreId } = useStoreScope();
  const { data: stores = [], isLoading } = useAccessibleStores();
  const [zuriOpen, setZuriOpen] = useState(false);

  const { permissions } = useAuthPermissions();
  const canReadContactEmails = permissions.includes("mail.messages.read");

  const role = session?.user?.role ?? null;
  const canUseGlobalSearch = role === "owner" || role === "manager";

  const { data: unreadCount = 0 } = useNewContactEmailCount(
    session,
    axios,
    activeStoreId,
    canReadContactEmails,
  );

  const { data: nudges = [] } = useGetNudges(session, axios, activeStoreId);

  return (
    <div className="fixed top-0 left-0 right-0 z-50 flex items-center gap-3 px-4 bg-white border-b h-14 sm:px-6">
      {/* Left: logo + store switcher */}
      <div className="flex items-center min-w-0 gap-3">
        <Link href="/dashboard" className="shrink-0">
          <Image
            src="/salescenta-icon.png"
            alt="Logo"
            width={28}
            height={28}
            priority
          />
        </Link>

        {/* Store switcher — desktop next to logo, mobile also here */}
        <div className="min-w-0 ml-3">
          {!isLoading && activeStoreId && (
            <StoreSwitcher
              stores={stores}
              value={activeStoreId}
              onChange={setActiveStoreId}
              className="w-40 sm:w-[200px]"
            />
          )}
        </div>
      </div>

      {/* Centre: global search */}
      <div className="absolute hidden -translate-x-1/2 sm:flex left-1/2">
        {canUseGlobalSearch ? <GlobalSearch /> : null}
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-3 ml-auto sm:gap-4">
        {canReadContactEmails && (
          <Link
            href="/contact-emails"
            className="relative flex items-center justify-center text-gray-600 hover:text-black"
            aria-label="Contact emails"
          >
            <Mail size={20} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>
        )}

        <button
          type="button"
          onClick={() => setZuriOpen(true)}
          className="relative flex items-center justify-center cursor-pointer"
          aria-label="Open Zuri"
        >
          <Image
            src="/zuri/Zuri.svg"
            alt=""
            width={26}
            height={26}
            className="object-contain"
          />
          {nudges.length > 0 && (
            <span className="absolute -top-2 -right-3 min-w-6 h-6 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
              {nudges.length > 99 ? "99+" : nudges.length}
            </span>
          )}
        </button>

        <Link href="/settings" aria-label="Settings">
          <FaCog
            size={21}
            className={`text-gray-600 hover:text-primary cursor-pointer ${
              pathname === "/settings" ? "text-primary" : ""
            }`}
          />
        </Link>

        <UserMenu
          name={session?.user?.firstName}
          email={session?.user?.email}
          avatar={session?.user?.avatar || ""}
        />
      </div>

      <ZuriPanel open={zuriOpen} onOpenChange={setZuriOpen} />
    </div>
  );
}

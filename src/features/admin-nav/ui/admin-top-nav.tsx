// features/admin-nav/ui/admin-top-nav.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Mail, Sparkles } from "lucide-react";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { FaCog } from "react-icons/fa";
import { UserMenu } from "./user-menu";
import { StoreSwitcher } from "./store-select";
import { GlobalSearch } from "./global-search";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";
import { useNewContactEmailCount } from "@/features/contact-emails/hooks/use-contact-emails";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { AndreaPanel } from "@/features/andrea/ui/andrea-panel";

export function AdminTopNav() {
  const axios = useAxiosAuth();
  const pathname = usePathname();
  const { data: session } = useSession();
  const { activeStoreId, setActiveStoreId } = useStoreScope();
  const { data: stores = [], isLoading } = useAccessibleStores();
  const [andreaOpen, setAndreaOpen] = useState(false);

  const permissions = session?.permissions ?? [];
  const canReadContactEmails = permissions.includes("mail.messages.read");

  const role = session?.user?.role ?? null;
  const canUseGlobalSearch = role === "owner" || role === "manager";

  const { data: unreadCount = 0 } = useNewContactEmailCount(
    session,
    axios,
    activeStoreId,
    canReadContactEmails,
  );

  return (
    <div className="fixed top-0 left-0 right-0 z-50 flex items-center gap-3 px-4 bg-white border-b h-14 sm:px-6">
      {/* Left: logo + store switcher */}
      <div className="flex items-center min-w-0 gap-3">
        <Link href="/dashboard" className="shrink-0">
          <Image
            src="/apple-touch-icon.png"
            alt="Logo"
            width={28}
            height={28}
            priority
          />
        </Link>

        {/* Store switcher — desktop next to logo, mobile also here */}
        <div className="min-w-0 ml-3">
          {!isLoading && (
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
          onClick={() => setAndreaOpen(true)}
          className="flex items-center justify-center text-gray-600 hover:text-primary"
          aria-label="Open Andrea"
        >
          <Sparkles size={20} />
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
          role={session?.user?.role || ""}
        />
      </div>

      <AndreaPanel open={andreaOpen} onOpenChange={setAndreaOpen} />
    </div>
  );
}

"use client";

import { AppImage } from "@/shared/ui/app-image";
import { cn } from "@/lib/utils";
import { personTone } from "@/shared/utils/person-tone";
import Link from "next/link";
import { createPortal } from "react-dom";
import { signOut } from "next-auth/react";
import {
  Compass,
  CreditCard,
  HelpCircle,
  LogOut,
  Settings,
  User,
} from "lucide-react";
import { openToursDialog } from "@/features/tours/tours";
import { ThemeSwitch } from "@/shared/ui/theme-switch";
import { FaUserCircle } from "react-icons/fa";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useEffect, useRef, useState } from "react";

type SidebarUserMenuProps = {
  name?: string | null;
  email?: string | null;
  avatar?: string | null;
  /** The icon rail has no room for the name/email column —
   * the trigger shrinks to just the avatar circle, centered. The popup
   * panel itself is unaffected: it's portaled to document.body and
   * already shows the full name/email/actions regardless of trigger
   * width. */
  iconOnly?: boolean;
  /** Links this person can open: Guided tours lists the tours they allow. */
  openLinks?: readonly string[];
};

function initialsFor(name?: string | null) {
  return (
    name
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") ?? ""
  );
}

/**
 * The bottom-pinned account row in the sidebar — replaces the old top-nav
 * UserMenu, which used to sit beside the settings cog. Same real content
 * (Profile/Settings/Billing/Logout), just relocated so the top nav is
 * reserved for notifications only. Built without a dropdown-menu
 * primitive: the popup is a plain fixed-position panel, portaled to
 * document.body (the sidebar's own overflow-hidden — needed for its
 * scroll fade mask — would otherwise clip anything positioned relative to
 * a node inside it), opening to the right of the trigger and bottom-
 * aligned with it. Closed on outside click, Escape, or scroll/resize.
 */
export function SidebarUserMenu({
  name,
  email,
  avatar,
  iconOnly,
  openLinks,
}: SidebarUserMenuProps) {
  const { permissions } = useAuthPermissions();
  const canReadBilling = permissions.includes("subscription.read");

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ left: number; bottom: number } | null>(
    null,
  );
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const openMenu = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      setCoords({
        left: rect.right + 8,
        bottom: window.innerHeight - rect.bottom,
      });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;

    const close = () => setOpen(false);
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const axios = useAxiosAuth();
  const initials = initialsFor(name);

  const handleLogout = async () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("activeStoreId");
    }
    // Direct call rather than useCreateMutation — that hook always shows
    // a success toast ("Created successfully!", not even apt for a
    // logout), and it's pointless here since signOut immediately
    // navigates away before anyone could read it.
    try {
      await axios.post("/api/auth/logout");
    } finally {
      await signOut({ callbackUrl: "/login" });
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        className={`flex items-center gap-3 rounded-lg py-2 text-left outline-none transition-colors hover:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-ring ${
          iconOnly ? "w-full justify-center" : "w-full px-2"
        }`}
        aria-label="Open account menu"
        aria-expanded={open}
      >
        <div
          className={cn(
            "flex shrink-0 items-center justify-center overflow-hidden rounded-full",
            iconOnly ? "size-8" : "size-9",
            personTone(name),
          )}
        >
          {avatar ? (
            <AppImage
              width={36}
              height={36}
              src={avatar}
              alt={name ?? "Profile"}
              className="h-full w-full object-cover"
            />
          ) : initials ? (
            <span className="text-xs font-semibold">{initials}</span>
          ) : (
            <FaUserCircle size={32} className="text-muted-foreground" />
          )}
        </div>

        {!iconOnly && (
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm font-medium">
              {name ?? "Account"}
            </div>
            {email ? (
              <div className="truncate text-[11px] text-muted-foreground">
                {email}
              </div>
            ) : null}
          </div>
        )}
      </button>

      {mounted &&
        open &&
        coords &&
        createPortal(
          <div
            ref={panelRef}
            role="menu"
            className="sidebar-text fixed z-50 w-72 rounded-md border bg-popover p-2 text-popover-foreground shadow-lg"
            style={{ left: coords.left, bottom: coords.bottom }}
          >
            <div className="flex flex-col items-center gap-2 px-2 py-3 text-center">
              <div
                className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full",
                  personTone(name),
                )}
              >
                {avatar ? (
                  <AppImage
                    width={48}
                    height={48}
                    src={avatar}
                    alt={name ?? "Profile"}
                    className="h-full w-full object-cover"
                  />
                ) : initials ? (
                  <span className="text-sm font-medium">{initials}</span>
                ) : (
                  <FaUserCircle size={48} className="text-muted-foreground" />
                )}
              </div>
              <div>
                <div className="text-sm font-medium">{name ?? "Account"}</div>
                {email ? (
                  <div className="text-xs text-muted-foreground">{email}</div>
                ) : null}
              </div>
            </div>

            <div className="my-1 h-px bg-border" />

            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              role="menuitem"
              className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm cursor-pointer hover:bg-muted"
            >
              <User className="h-4 w-4" />
              Profile
            </Link>

            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              role="menuitem"
              className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm cursor-pointer hover:bg-muted"
            >
              <Settings className="h-4 w-4" />
              Settings
            </Link>

            {/* ── Billing — owner only ── */}
            {canReadBilling && (
              <Link
                href="/billing"
                onClick={() => setOpen(false)}
                role="menuitem"
                className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm cursor-pointer hover:bg-muted"
              >
                <CreditCard className="h-4 w-4" />
                Billing
              </Link>
            )}

            {/* The guided tours (features/tours): they play here, on the
                store's own records, and list only what this person can
                open. */}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openToursDialog(openLinks ?? null);
              }}
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm cursor-pointer hover:bg-muted"
            >
              <Compass className="h-4 w-4" />
              Guided tours
            </button>

            <a
              href="https://support.salescenta.com/"
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              role="menuitem"
              className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm cursor-pointer hover:bg-muted"
            >
              <HelpCircle className="h-4 w-4" />
              Help
            </a>

            {/* A setting rather than a page, so it lives right here: one
                tap to switch, nothing to navigate to. */}
            <div className="flex items-center justify-between gap-2 px-2 py-1.5">
              <span className="text-sm">Theme</span>
              <ThemeSwitch />
            </div>

            <div className="my-1 h-px bg-border" />

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                handleLogout();
              }}
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm cursor-pointer hover:bg-muted"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isAxiosError } from "axios";
import { cn } from "@/lib/utils";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAgentSettings } from "../hooks/use-agent-settings";
import { AgentFace } from "./agent-faces";

const SECTIONS = [
  { label: "Overview", href: "/temi" },
  { label: "Train", href: "/temi/train" },
  { label: "Settings", href: "/temi/settings" },
] as const;

/**
 * Temi's section: the admin's sidebar narrows to the icon rail (nav-rail),
 * and Temi's own menu sits beside the page, the way the AI Assistant's
 * chats do. On phones the menu is a row of tabs.
 */
export function AgentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { activeStoreId } = useStoreScope();
  const storeId = activeStoreId ?? undefined;
  const { data: settings, isPending, error } = useAgentSettings(storeId);
  const name = settings?.name ?? "Temi";

  const body = !storeId ? (
    <EmptyState
      title="Choose a store"
      description="Your assistant is set up for each store. Pick one in the store switcher."
    />
  ) : isAxiosError(error) && error.response?.status === 403 ? (
    <EmptyState
      title="Only owners and managers can set this up"
      description="Ask the store's owner to give you the manager role."
    />
  ) : isPending ? (
    <Loading />
  ) : (
    children
  );

  const active = (href: string) =>
    href === "/temi" ? pathname === "/temi" : !!pathname?.startsWith(href);

  return (
    <div className="lg:flex">
      {/* A tinted column from the top bar to the foot of the window, like
          the AI Assistant's chats, so it reads apart from the main
          sidebar. The negative margins undo the page's padding; it sticks
          under the top bar (fixed, 48px) as the page scrolls. */}
      <aside
        aria-label={name}
        className="sticky top-12 hidden h-[calc(100dvh-48px)] w-56 shrink-0 flex-col border-r border-border bg-muted px-3 pt-[22px] lg:-mb-6 lg:-ml-5 lg:-mt-[22px] lg:flex"
      >
        <div className="flex h-9 items-center gap-2.5 pl-2">
          {settings && <AgentFace persona={settings.persona} size={24} />}
          <h2 className="truncate text-[15px] font-semibold tracking-tight text-foreground">
            {name}
          </h2>
        </div>
        <nav className="mt-4 space-y-0.5">
          {SECTIONS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              aria-current={active(s.href) ? "page" : undefined}
              className={cn(
                "block rounded-lg px-2 py-1.5 text-sm transition-colors",
                active(s.href)
                  ? "bg-background font-medium text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
                  : "text-foreground/80 hover:bg-background/70 hover:text-foreground",
              )}
            >
              {s.label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1 lg:pl-6">
        <nav className="mb-4 flex gap-5 border-b lg:hidden">
          {SECTIONS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              aria-current={active(s.href) ? "page" : undefined}
              className={cn(
                "-mb-px border-b-2 pb-2 text-sm transition-colors",
                active(s.href)
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {s.label}
            </Link>
          ))}
        </nav>
        {body}
      </div>
    </div>
  );
}

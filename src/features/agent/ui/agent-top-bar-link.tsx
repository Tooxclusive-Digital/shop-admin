"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { AGENT_PATH } from "../agent-paths";
import { useAgentSettings } from "../hooks/use-agent-settings";
import { AgentNavIcon } from "./agent-nav-icon";

/**
 * Temi's face beside the bell (Tyler, 2026-12-06): its pages are in
 * Settings, and this is the quick way in to see how it's doing. Owners
 * and managers only, as for its settings row. Not on a phone, where the
 * bar is full (like Ask); there it's in the Settings list.
 */
export function AgentTopBarLink() {
  const pathname = usePathname();
  const { permissions } = useAuthPermissions();
  const canSetUp = permissions.includes("stores.update");
  const { activeStoreId } = useStoreScope();
  const { data: agent } = useAgentSettings(
    activeStoreId ?? undefined,
    canSetUp,
  );
  if (!canSetUp) return null;

  const name = agent?.name ?? "Temi";
  const active =
    pathname === AGENT_PATH || !!pathname?.startsWith(`${AGENT_PATH}/`);

  return (
    <Link
      href={AGENT_PATH}
      aria-label={name}
      aria-current={active ? "page" : undefined}
      title={name}
      className={cn(
        "hidden size-9 items-center justify-center rounded-md transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:flex",
        active && "bg-muted",
      )}
    >
      <AgentNavIcon size={20} />
    </Link>
  );
}

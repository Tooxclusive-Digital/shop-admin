"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useInboxCounts, useInboxList } from "../hooks/use-inbox";
import type { InboxChannel, InboxTab } from "../types/inbox";
import { ChatsList } from "./chats-list";
import { ChatThread } from "./chat-thread";

/**
 * Chats: every conversation with customers in the store, from its website
 * and its Instagram (WhatsApp later), the agent's and the team's. The list
 * on the left, the open chat beside it, the customer on the right. On
 * phones, one at a time.
 */
export function ChatsPage() {
  const { activeStoreId } = useStoreScope();
  const storeId = activeStoreId ?? undefined;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const selected = params.get("c");
  const [tab, setTab] = useState<InboxTab>("all");
  const [channel, setChannel] = useState<InboxChannel | undefined>();
  const { data: counts } = useInboxCounts(
    storeId,
    undefined,
    undefined,
    channel,
  );
  const { data: chats = [], isPending } = useInboxList(storeId, tab, channel);
  const agent = counts?.agentProfile ?? null;
  const onInstagram = !!counts?.channels?.includes("instagram");

  const select = (id: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (id) next.set("c", id);
    else next.delete("c");
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, {
      scroll: false,
    });
  };

  // Switching store leaves the other store's chat. A link straight to a
  // chat (?c=) still opens it on first load, whichever store is chosen.
  const lastStore = useRef(activeStoreId);
  useEffect(() => {
    const was = lastStore.current;
    lastStore.current = activeStoreId;
    if (was && activeStoreId && was !== activeStoreId) {
      // The other store may have no Instagram to show.
      setChannel(undefined);
      if (selected) select(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on a store change
  }, [activeStoreId]);

  if (!storeId) {
    return (
      <EmptyState
        title="Choose a store"
        description="Chats are kept for each store. Pick one in the store switcher."
      />
    );
  }

  return (
    // Edge to edge, from the top bar to the foot of the window (the tab bar
    // on phones): the margins undo the page's padding in the admin layout.
    <div className="-mx-3 -mb-20 -mt-[18px] flex h-[calc(100dvh-112px)] sm:-mx-5 md:-mb-6 md:h-[calc(100dvh-48px)]">
      <ChatsList
        agent={agent}
        counts={counts}
        tab={tab}
        onTab={setTab}
        channel={channel}
        onChannel={setChannel}
        chats={chats}
        loading={isPending}
        activeId={selected}
        onSelect={select}
        className={cn(selected ? "hidden lg:flex" : "flex")}
      />
      <div
        className={cn("min-w-0 flex-1", selected ? "flex" : "hidden lg:flex")}
      >
        {selected ? (
          <ChatThread
            key={selected}
            conversationId={selected}
            agent={agent}
            onBack={() => select(null)}
          />
        ) : (
          <div className="flex flex-1 items-center justify-center px-6 text-center">
            <p className="max-w-sm text-sm text-muted-foreground">
              {agent?.live
                ? `Pick a chat. ${agent.name} answers customers, and passes chats to you when it needs someone.`
                : onInstagram
                  ? "Pick a chat. Messages to your Instagram show here, for your team to answer."
                  : "Pick a chat. When you switch your assistant on for your website, customers' chats show here."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

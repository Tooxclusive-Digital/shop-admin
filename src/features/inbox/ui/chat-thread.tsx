"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { format, formatDistanceStrict } from "date-fns";
import { ArrowLeft, Hand } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import Loading from "@/shared/ui/loading";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useFormatMoney } from "@/shared/utils/format-money";
import { AgentFace } from "@/features/agent/ui/agent-faces";
import {
  useInboxAction,
  useInboxReply,
  useInboxThread,
} from "../hooks/use-inbox";
import type {
  InboxAgent,
  InboxMessage,
  InboxReplyState,
  InboxThread,
} from "../types/inbox";
import { ChatAttachments } from "./chat-attachments";
import { chatName, InstagramMark } from "./chats-list";

// What the agent looked up, said plainly.
const LOOKUP_LABELS: Record<string, string> = {
  search_products: "products",
  browse_collection: "products",
  get_product: "product details",
  check_availability: "stock",
  get_delivery_options: "delivery fees",
  get_pickup_points: "pickup points",
  get_store_info: "shop details",
  get_my_orders: "orders",
  get_order_status: "orders",
  make_checkout_link: "made a cart",
};

function lookedUp(names: string[]) {
  const labels = [
    ...new Set(names.map((n) => LOOKUP_LABELS[n]).filter(Boolean)),
  ];
  return labels.length ? `Looked up ${labels.join(", ")}` : null;
}

/** Who the chat is with, by the best name there is for them. */
function threadName({ conversation: c, customer }: InboxThread) {
  return chatName({
    ...c,
    name:
      customer?.name ??
      c.contactName ??
      (c.contactHandle ? `@${c.contactHandle}` : null),
  });
}

/**
 * "@ada.o", opening their Instagram profile. When that's also the only
 * name there is for them, it isn't said twice.
 */
function InstagramProfile({ handle, name }: { handle: string; name: string }) {
  return (
    <a
      href={`https://www.instagram.com/${encodeURIComponent(handle)}/`}
      target="_blank"
      rel="noreferrer"
      className="hover:text-foreground hover:underline"
    >
      {name === `@${handle}` ? "Instagram profile" : `@${handle}`}
    </a>
  );
}

/**
 * One chat: the conversation, the agent's handover, and the reply box.
 * Replying takes the chat over (the agent stops on it); Hand back gives it
 * back. The customer and their orders sit beside it on wide screens.
 */
export function ChatThread({
  conversationId,
  agent,
  onBack,
}: {
  conversationId: string;
  agent: InboxAgent | null;
  onBack: () => void;
}) {
  const {
    data: thread,
    isPending,
    dataUpdatedAt,
  } = useInboxThread(conversationId);
  const { permissions } = useAuthPermissions();
  const canReply = permissions.includes("inbox.reply");
  const canManage = permissions.includes("inbox.manage");
  const reply = useInboxReply(conversationId);
  const action = useInboxAction(conversationId);
  const [draft, setDraft] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const count = thread?.messages.length ?? 0;

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [count, conversationId]);

  // Photos make the chat taller as they load, so stay at the newest
  // message, unless they've scrolled up to read.
  const atEnd = useRef(true);
  const stayAtEnd = () => {
    if (atEnd.current) bottom.current?.scrollIntoView({ block: "end" });
  };

  if (isPending || !thread) return <Loading />;

  const c = thread.conversation;
  const agentName = agent?.name ?? "Temi";
  const name = threadName(thread);
  const open = c.status === "open";
  const onInstagram = c.channel === "instagram";
  // On Instagram, only when the agent is switched on for it: otherwise the
  // chat would come straight back to the team.
  const handsBack =
    !!agent && (!onInstagram || !!agent.channels?.includes("instagram"));
  const send = () => {
    const body = draft.trim();
    if (!body) return;
    reply.mutate(body, { onSuccess: () => setDraft("") });
  };

  return (
    <div className="flex min-h-0 flex-1">
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border px-5 py-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to chats"
            className="-ml-2 flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted lg:hidden"
          >
            <ArrowLeft className="size-4" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {onInstagram ? (
                <>
                  <InstagramMark className="mr-1 inline size-3.5 align-[-2px]" />
                  {c.contactHandle ? (
                    <InstagramProfile handle={c.contactHandle} name={name} />
                  ) : (
                    "Instagram"
                  )}
                </>
              ) : (
                "Website chat"
              )}
              {c.contactPhone ? ` · ${c.contactPhone}` : ""}
              {c.contactEmail ? ` · ${c.contactEmail}` : ""}
            </p>
          </div>
          {open && canReply && c.handledBy === "agent" && (
            <Button
              variant="outline"
              size="sm"
              disabled={action.isPending}
              onClick={() => action.mutate("take-over")}
            >
              <Hand className="size-4" />
              Take over
            </Button>
          )}
          {open && canReply && c.handledBy === "team" && handsBack && (
            <Button
              variant="ghost"
              size="sm"
              disabled={action.isPending}
              onClick={() => action.mutate("hand-back")}
            >
              Hand back to {agentName}
            </Button>
          )}
          {canManage && (
            <Button
              variant="ghost"
              size="sm"
              disabled={action.isPending}
              onClick={() => action.mutate(open ? "close" : "reopen")}
            >
              {open ? "Close" : "Reopen"}
            </Button>
          )}
        </header>

        <div
          className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5"
          onScroll={({ currentTarget: el }) => {
            atEnd.current =
              el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          onLoadCapture={stayAtEnd}
          onLoadedMetadataCapture={stayAtEnd}
        >
          {thread.messages.map((m) => (
            <Message key={m.id} m={m} agent={agent} />
          ))}
          {open && c.handledBy === "team" && c.handoverReason && (
            <p className="mx-auto flex max-w-[86%] items-start gap-1.5 rounded-lg bg-amber-500/10 px-3 py-2 text-[13px] text-amber-800 dark:text-amber-300">
              <Hand className="mt-0.5 size-3.5 shrink-0" />
              <span>
                {agentName} passed this to you:{" "}
                <b className="font-semibold">{c.handoverReason}</b>
              </span>
            </p>
          )}
          <div ref={bottom} />
        </div>

        {open && canReply && thread.reply?.closesAt && thread.reply.open && (
          <ReplyWindow closesAt={thread.reply.closesAt} now={dataUpdatedAt} />
        )}
        {open && canReply && thread.reply && !thread.reply.open ? (
          <ReplyLocked reply={thread.reply} canManage={canManage} />
        ) : open && canReply ? (
          <form
            className="m-4 mt-0 flex items-end gap-2 rounded-xl border border-border p-2"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder={
                c.handledBy === "agent"
                  ? `Reply to ${name}. ${agentName} stops on this chat until you hand it back.`
                  : `Reply to ${name}`
              }
              className="max-h-32 min-h-10 resize-none border-0 shadow-none focus-visible:ring-0"
            />
            <Button
              type="submit"
              size="sm"
              disabled={!draft.trim() || reply.isPending}
            >
              Send
            </Button>
          </form>
        ) : (
          <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
            {open
              ? "You can read this chat. Replying needs the Chats reply permission."
              : "This chat is closed."}
          </p>
        )}
      </section>
      <CustomerPanel thread={thread} />
    </div>
  );
}

// Close enough to the end that it's worth catching the eye.
const SOON_MS = 3 * 60 * 60 * 1000;

/**
 * How long is left to reply on Instagram, above the reply box. `now` is
 * when the chat was last fetched, which is every few seconds.
 */
function ReplyWindow({ closesAt, now }: { closesAt: string; now: number }) {
  const closes = new Date(closesAt);
  const soon = closes.getTime() - now < SOON_MS;
  return (
    <p
      className={cn(
        "px-5 pb-2 text-xs",
        soon ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground",
      )}
    >
      Instagram lets you reply for another{" "}
      {formatDistanceStrict(closes, now, { roundingMethod: "floor" })}.
    </p>
  );
}

/** Why there's no reply box, and what to do instead. */
function ReplyLocked({
  reply,
  canManage,
}: {
  reply: InboxReplyState;
  canManage: boolean;
}) {
  return (
    <p className="border-t border-border px-5 py-3 text-[13px] leading-relaxed text-muted-foreground">
      {reply.reason === "disconnected" ? (
        <>
          Instagram isn&apos;t connected, so you can&apos;t reply here.{" "}
          {canManage ? (
            <Link
              href="/settings/integrations"
              className="font-medium text-primary hover:underline"
            >
              Connect it in Settings
            </Link>
          ) : (
            "Ask an owner or manager to connect it in Settings."
          )}
        </>
      ) : (
        "Instagram only allows replies here for 24 hours after the customer's last message. Reply from the Instagram app, or here once they write again."
      )}
    </p>
  );
}

function Message({ m, agent }: { m: InboxMessage; agent: InboxAgent | null }) {
  const time = format(new Date(m.createdAt), "HH:mm");
  if (m.author === "system") {
    return (
      <p className="text-center text-xs text-muted-foreground">
        {m.body} · {time}
      </p>
    );
  }
  const attachments = m.attachments ?? [];
  if (m.author === "customer") {
    return (
      <div className="flex flex-col items-end gap-1">
        {attachments.length > 0 && (
          <ChatAttachments attachments={attachments} />
        )}
        {m.body && (
          <p className="max-w-[78%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-sm">
            {m.body}
          </p>
        )}
        <span className="text-[11px] text-muted-foreground">{time}</span>
      </div>
    );
  }
  const failed = m.deliveryStatus === "failed";
  const looked = m.author === "agent" ? lookedUp(m.lookedUp) : null;
  return (
    <div className="flex max-w-[82%] items-start gap-2.5">
      {m.author === "agent" ? (
        <AgentFace
          persona={agent?.persona ?? "woman"}
          size={28}
          className="shrink-0"
        />
      ) : (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
          {(m.staffName ?? "T").charAt(0).toUpperCase()}
        </span>
      )}
      <div className="min-w-0">
        {attachments.length > 0 && (
          <div className="mb-1 flex">
            <ChatAttachments attachments={attachments} />
          </div>
        )}
        {m.body && (
          <p className="whitespace-pre-wrap break-words text-sm">{m.body}</p>
        )}
        <p className="mt-1 text-[11px] text-muted-foreground">
          {m.author === "agent"
            ? (agent?.name ?? "Temi")
            : m.fromApp
              ? "Sent from Instagram"
              : (m.staffName ?? "Team")}
          {" · "}
          {time}
          {m.deliveryStatus === "sending" ? " · Sending" : ""}
          {looked ? ` · ${looked}` : ""}
        </p>
        {failed && (
          <p className="mt-0.5 text-xs text-destructive">
            Not sent. {m.deliveryError}
          </p>
        )}
      </div>
    </div>
  );
}

/** Who the customer is, and their latest orders. */
function CustomerPanel({ thread }: { thread: InboxThread }) {
  const { money } = useFormatMoney();
  const c = thread.conversation;
  const customer = thread.customer;
  return (
    <aside className="hidden w-72 shrink-0 flex-col gap-4 overflow-y-auto border-l border-border px-5 py-5 xl:flex">
      <div>
        <p className="text-sm font-semibold">{threadName(thread)}</p>
        <p className="text-xs text-muted-foreground">
          {customer ? "Customer" : c.contactHandle ? null : "Guest"}
          {customer && c.contactHandle ? " · " : ""}
          {c.contactHandle && (
            <InstagramProfile
              handle={c.contactHandle}
              name={threadName(thread)}
            />
          )}
        </p>
      </div>
      <dl className="space-y-2 text-sm">
        {(customer?.phone || c.contactPhone) && (
          <div>
            <dt className="text-xs text-muted-foreground">Phone</dt>
            <dd>{customer?.phone || c.contactPhone}</dd>
          </div>
        )}
        {(customer?.email || c.contactEmail) && (
          <div>
            <dt className="text-xs text-muted-foreground">Email</dt>
            <dd className="break-all">{customer?.email || c.contactEmail}</dd>
          </div>
        )}
        {!customer && !c.contactPhone && !c.contactEmail && (
          <p className="text-xs text-muted-foreground">
            No contact details yet. Ask in the chat if you need to follow up.
          </p>
        )}
      </dl>
      {customer && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Latest orders</p>
          {customer.orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {customer.orders.map((o) => (
                <li key={o.id}>
                  <Link
                    href={`/sales/orders/${o.id}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-muted/60"
                  >
                    <span>
                      <span className="font-medium">{o.orderNumber}</span>
                      <span className="block text-xs capitalize text-muted-foreground">
                        {o.status.replace(/_/g, " ")}
                      </span>
                    </span>
                    <span className="tabular-nums">
                      {money(o.total, o.currency)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link
            href={`/customers/${customer.id}`}
            className={cn("text-sm font-medium text-primary hover:underline")}
          >
            Open customer
          </Link>
        </div>
      )}
    </aside>
  );
}

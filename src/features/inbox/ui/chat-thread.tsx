"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatDistanceStrict } from "date-fns";
import { ArrowLeft, ExternalLink, Hand, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import Loading from "@/shared/ui/loading";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useFormatMoney } from "@/shared/utils/format-money";
import { AssistantComposer } from "@/features/assistant/ui/assistant-composer";
import {
  useInboxAction,
  useInboxReply,
  useInboxThread,
} from "../hooks/use-inbox";
import type { InboxAgent, InboxReplyState, InboxThread } from "../types/inbox";
import { ChatMessages } from "./chat-messages";
import { chatName } from "./chats-list";
import { ContactAvatar } from "./contact-avatar";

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

const instagramUrl = (handle: string) =>
  `https://www.instagram.com/${encodeURIComponent(handle)}/`;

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
  const lastTop = useRef(0);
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
    <div className="flex min-h-0 min-w-0 flex-1">
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border px-3 py-3 lg:px-6">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to chats"
            className="flex size-9 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-muted lg:hidden"
          >
            <ArrowLeft className="size-5" />
          </button>
          <ContactAvatar name={name} instagram={onInstagram} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-sans text-[15px] font-semibold leading-5">
              {name}
            </h2>
            <p className="truncate text-[13px] leading-5 text-muted-foreground">
              {c.contactHandle && name !== `@${c.contactHandle}` && (
                <span className="hidden sm:inline">
                  <a
                    href={instagramUrl(c.contactHandle)}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-foreground hover:underline"
                  >
                    @{c.contactHandle}
                  </a>
                  {" · "}
                </span>
              )}
              {/* Beside the chat on wide screens. */}
              <span className="hidden sm:inline xl:hidden">
                {c.contactPhone && name !== c.contactPhone
                  ? `${c.contactPhone} · `
                  : ""}
                {c.contactEmail && name !== c.contactEmail
                  ? `${c.contactEmail} · `
                  : ""}
              </span>
              {!open
                ? "Closed"
                : c.handledBy === "agent"
                  ? `${agentName} is answering`
                  : "With the team"}
            </p>
          </div>
          {open && canReply && c.handledBy === "agent" && (
            <Button
              variant="outline"
              size="sm"
              disabled={action.isPending}
              onClick={() => action.mutate("take-over")}
            >
              <Hand className="hidden size-4 sm:block" />
              Take over
            </Button>
          )}
          {open && canReply && c.handledBy === "team" && handsBack && (
            <Button
              variant="outline"
              size="sm"
              disabled={action.isPending}
              onClick={() => action.mutate("hand-back")}
            >
              Hand back
              <span className="-ml-1 hidden sm:inline">to {agentName}</span>
            </Button>
          )}
          {canManage &&
            (open ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="Close chat"
                    disabled={action.isPending}
                    onClick={() => action.mutate("close")}
                    className="-mr-1 flex size-9 shrink-0 items-center justify-center rounded-md text-foreground transition-colors hover:bg-muted disabled:opacity-50 lg:-mr-2"
                  >
                    <X className="size-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={6}>
                  Close chat
                </TooltipContent>
              </Tooltip>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled={action.isPending}
                onClick={() => action.mutate("reopen")}
              >
                Reopen
              </Button>
            ))}
        </header>

        <div
          className="no-scrollbar relative flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden"
          onScroll={({ currentTarget: el }) => {
            // A photo loading leaves the end further away without anyone
            // scrolling, so only moving up counts as reading back.
            if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) {
              atEnd.current = true;
            } else if (el.scrollTop < lastTop.current) {
              atEnd.current = false;
            }
            lastTop.current = el.scrollTop;
          }}
          onLoadCapture={stayAtEnd}
          onLoadedMetadataCapture={stayAtEnd}
        >
          {/* A short chat sits at the foot, by the reply box. */}
          <div className="mt-auto flex flex-col gap-4 px-3.5 py-5 lg:px-6">
            <ChatMessages
              messages={thread.messages}
              agent={agent}
              customerName={name}
            />
            {open && c.handledBy === "team" && c.handoverReason && (
              <p className="flex max-w-[86%] items-start gap-1.5 self-center rounded-lg bg-amber-500/10 px-3 py-2 text-[13px] text-amber-800 dark:text-amber-300">
                <Hand className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  {agentName} passed this to you:{" "}
                  <b className="font-semibold">{c.handoverReason}</b>
                </span>
              </p>
            )}
          </div>
          <div ref={bottom} />
        </div>

        {open && canReply && thread.reply && !thread.reply.open ? (
          <ReplyLocked reply={thread.reply} canManage={canManage} />
        ) : open && canReply ? (
          <div className="px-3.5 pb-4 lg:px-6">
            <AssistantComposer
              value={draft}
              onChange={setDraft}
              onSubmit={send}
              busy={reply.isPending}
              maxLength={2000}
              leading={false}
              placeholder={`Reply to ${c.contactHandle ? `@${c.contactHandle}` : name}`}
            />
            <ReplyNote
              stops={c.handledBy === "agent" ? agentName : null}
              closesAt={thread.reply?.closesAt ?? null}
              now={dataUpdatedAt}
            />
          </div>
        ) : (
          <p className="border-t border-border px-5 py-3 text-xs lg:px-6 text-muted-foreground">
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
 * Under the reply box: that replying stops the agent, and how long is left
 * to reply on Instagram. `now` is when the chat was last fetched, which is
 * every few seconds.
 */
function ReplyNote({
  stops,
  closesAt,
  now,
}: {
  /** The agent's name, while it's the one answering. */
  stops: string | null;
  closesAt: string | null;
  now: number;
}) {
  if (!stops && !closesAt) return null;
  const closes = closesAt ? new Date(closesAt) : null;
  const soon = !!closes && closes.getTime() - now < SOON_MS;
  return (
    <p className="px-5 pt-2 text-xs text-muted-foreground">
      {stops && `${stops} stops when you reply. `}
      {closes && (
        <span className={cn(soon && "text-amber-700 dark:text-amber-400")}>
          Instagram lets you reply for another{" "}
          {formatDistanceStrict(closes, now, { roundingMethod: "floor" })}.
        </span>
      )}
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
    <p className="border-t border-border px-5 py-3 text-[13px] lg:px-6 leading-relaxed text-muted-foreground">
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

/** Who the customer is, and their latest orders. */
function CustomerPanel({ thread }: { thread: InboxThread }) {
  const { money } = useFormatMoney();
  const c = thread.conversation;
  const customer = thread.customer;
  const name = threadName(thread);
  const phone = customer?.phone || c.contactPhone;
  const email = customer?.email || c.contactEmail;
  return (
    <aside
      aria-label="Customer"
      className="no-scrollbar hidden w-72 shrink-0 flex-col overflow-y-auto border-l border-border px-5 py-6 xl:flex"
    >
      <div className="flex flex-col items-center pb-5 text-center">
        <ContactAvatar
          name={name}
          instagram={c.channel === "instagram"}
          size="lg"
        />
        <p className="mt-3 max-w-full break-words text-[15px] font-semibold leading-5">
          {name}
        </p>
        {customer ? (
          <Link
            href={`/customers/${customer.id}`}
            className="mt-1 text-[13px] font-medium text-primary hover:underline"
          >
            Open customer
          </Link>
        ) : (
          c.channel === "web" && (
            <p className="mt-1 text-[13px] text-muted-foreground">Guest</p>
          )
        )}
        {c.contactHandle && (
          <a
            href={instagramUrl(c.contactHandle)}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"
          >
            Open on Instagram
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        )}
      </div>

      <PanelSection title="Contact">
        {phone || email ? (
          <dl className="space-y-2 text-sm">
            {phone && (
              <div>
                <dt className="text-xs text-muted-foreground">Phone</dt>
                <dd>{phone}</dd>
              </div>
            )}
            {email && (
              <div>
                <dt className="text-xs text-muted-foreground">Email</dt>
                <dd className="break-all">{email}</dd>
              </div>
            )}
          </dl>
        ) : (
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            No phone or email yet. Ask in the chat if you need to follow up.
          </p>
        )}
      </PanelSection>

      <PanelSection title="Latest orders">
        {!customer?.orders.length ? (
          <p className="text-[13px] text-muted-foreground">
            {customer ? "No orders yet." : "None linked to this chat."}
          </p>
        ) : (
          <ul className="-my-2 divide-y divide-border">
            {customer.orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/sales/orders/${o.id}`}
                  className="-mx-2 flex items-center justify-between gap-2 rounded-md px-2 py-2 text-sm hover:bg-muted"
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
      </PanelSection>
    </aside>
  );
}

function PanelSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-border py-4">
      <h3 className="mb-2 font-sans text-[13px] font-semibold">{title}</h3>
      {children}
    </section>
  );
}

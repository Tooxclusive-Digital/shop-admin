"use client";

import { Fragment } from "react";
import {
  differenceInMinutes,
  format,
  isSameDay,
  isSameYear,
  isToday,
  isYesterday,
} from "date-fns";
import { cn } from "@/lib/utils";
import { LinkedText } from "@/shared/ui/linked-text";
import { AgentFace } from "@/features/agent/ui/agent-faces";
import type { InboxAgent, InboxMessage } from "../types/inbox";
import { ChatAttachments } from "./chat-attachments";
import { ContactAvatar, InstagramMark } from "./contact-avatar";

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

// Messages sent this close together by one person share a name and time.
const TOGETHER_MINUTES = 5;

function together(a: InboxMessage, b: InboxMessage) {
  return (
    a.author !== "system" &&
    a.author === b.author &&
    a.staffName === b.staffName &&
    a.fromApp === b.fromApp &&
    isSameDay(new Date(a.createdAt), new Date(b.createdAt)) &&
    differenceInMinutes(new Date(b.createdAt), new Date(a.createdAt)) <
      TOGETHER_MINUTES
  );
}

/** One person's messages in a row, so their name and time show once. */
function inGroups(messages: InboxMessage[]) {
  const groups: InboxMessage[][] = [];
  for (const m of messages) {
    const group = groups.at(-1);
    const last = group?.at(-1);
    if (group && last && together(last, m)) group.push(m);
    else groups.push([m]);
  }
  return groups;
}

/** "Today", "Yesterday", "Friday 2 January". */
function dayName(date: Date) {
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(
    date,
    isSameYear(date, new Date()) ? "EEEE d MMMM" : "d MMMM yyyy",
  );
}

/**
 * The conversation, the way round Instagram and WhatsApp show it to a
 * shop: the customer on the left, the shop on the right, the team's
 * replies in blue and the agent's in pale blue.
 */
export function ChatMessages({
  messages,
  agent,
  customerName,
}: {
  messages: InboxMessage[];
  agent: InboxAgent | null;
  customerName: string;
}) {
  const groups = inGroups(messages);
  return (
    <>
      {groups.map((group, i) => {
        const day = new Date(group[0].createdAt);
        const before = groups[i - 1]?.[0];
        const newDay = !before || !isSameDay(new Date(before.createdAt), day);
        return (
          <Fragment key={group[0].id}>
            {newDay && (
              <div className="flex items-center gap-3.5 text-xs font-medium text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
                {dayName(day)}
              </div>
            )}
            <Group group={group} agent={agent} customerName={customerName} />
          </Fragment>
        );
      })}
    </>
  );
}

function Group({
  group,
  agent,
  customerName,
}: {
  group: InboxMessage[];
  agent: InboxAgent | null;
  customerName: string;
}) {
  const last = group[group.length - 1];
  const time = format(new Date(last.createdAt), "HH:mm");

  if (last.author === "system") {
    return (
      <p className="self-center text-center text-xs text-muted-foreground">
        {last.body.replace(/\.$/, "")} · {time}
      </p>
    );
  }

  const ours = last.author !== "customer";
  const byAgent = last.author === "agent";
  const looked = byAgent ? lookedUp(group.flatMap((m) => m.lookedUp)) : null;
  const sender = byAgent
    ? (agent?.name ?? "Temi")
    : last.fromApp
      ? "Sent from Instagram"
      : (last.staffName ?? "Team");

  return (
    <div
      className={cn(
        "flex max-w-[88%] items-end gap-2.5 md:max-w-[min(76%,36rem)]",
        ours && "flex-row-reverse self-end",
      )}
    >
      {/* Level with the last bubble, above the line with the time. */}
      <span className="mb-5 flex size-7 shrink-0 items-center justify-center">
        {!ours ? (
          <ContactAvatar name={customerName} size="sm" />
        ) : byAgent ? (
          <AgentFace
            persona={agent?.persona ?? "woman"}
            size={36}
            className="shrink-0"
          />
        ) : (
          <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {last.fromApp ? (
              <InstagramMark />
            ) : (
              (last.staffName ?? "T").charAt(0).toUpperCase()
            )}
          </span>
        )}
      </span>
      <div
        className={cn(
          "flex min-w-0 flex-col gap-1",
          ours ? "items-end" : "items-start",
        )}
      >
        {group.map((m) => (
          <Bubble key={m.id} m={m} last={m === last} />
        ))}
        <p
          className={cn(
            "px-1 text-[11px] leading-4 text-muted-foreground",
            ours && "text-right",
          )}
        >
          {ours ? (
            `${sender} · `
          ) : (
            <span className="sr-only">{customerName}, </span>
          )}
          {time}
          {group.some((m) => m.deliveryStatus === "sending")
            ? " · Sending"
            : ""}
          {looked ? ` · ${looked}` : ""}
        </p>
      </div>
    </div>
  );
}

/** One message: what came with it, its words, and whether it failed. */
function Bubble({ m, last }: { m: InboxMessage; last: boolean }) {
  const ours = m.author !== "customer";
  const attachments = m.attachments ?? [];
  return (
    <>
      {attachments.length > 0 && (
        <ChatAttachments attachments={attachments} ours={ours} />
      )}
      {m.body && (
        <p
          className={cn(
            "max-w-full rounded-[18px] px-3.5 py-2 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap",
            m.author === "customer"
              ? "bg-foreground/[0.07]"
              : m.author === "agent"
                ? "bg-primary/10"
                : "bg-primary text-primary-foreground",
            // The last one points at who said it.
            last && (ours ? "rounded-br-md" : "rounded-bl-md"),
          )}
        >
          <LinkedText
            text={m.body}
            short
            linkClassName={
              m.author === "staff" ? "text-primary-foreground" : "text-primary"
            }
          />
        </p>
      )}
      {m.deliveryStatus === "failed" && (
        <p className="px-1 text-right text-xs text-destructive">
          Not sent. {m.deliveryError}
        </p>
      )}
    </>
  );
}

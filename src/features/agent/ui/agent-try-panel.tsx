"use client";

import { Fragment, useRef, useState } from "react";
import { ChevronRight, RotateCcw, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { PiHandWaving } from "react-icons/pi";
import { cn } from "@/lib/utils";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
import { customerName } from "@/features/customers/lib/customer-name";
import {
  AssistantComposer,
  type AssistantComposerHandle,
} from "@/features/assistant/ui/assistant-composer";
import { useAgentTry } from "../hooks/use-agent-try";
import type { AgentSettings, AgentToolCall, TryMessage } from "../types/agent";
import { AgentFace } from "./agent-faces";

// What each tool did, for "What [name] looked up".
const TOOL_LABELS: Record<string, string> = {
  search_products: "Searched products",
  browse_collection: "Browsed a collection",
  get_product: "Opened a product",
  check_availability: "Checked stock",
  get_delivery_options: "Delivery fees",
  get_pickup_points: "Pickup points",
  get_store_info: "Shop details",
  get_my_orders: "Their orders",
  make_checkout_link: "Made a cart",
  hand_over: "Passed to you",
};

function toolSummary(call: AgentToolCall): string {
  const a = call.args ?? {};
  const pick =
    a.query ?? a.product ?? a.collection ?? a.state ?? a.reason ?? null;
  if (Array.isArray(a.items)) return `${a.items.length} item(s)`;
  return typeof pick === "string" ? pick : "";
}

const STARTERS = [
  "Hi",
  "What do you sell?",
  "How much is delivery to Abuja?",
  "Can I pay by transfer?",
];

/**
 * "Try [name]": the merchant plays a customer, as a guest or as one of
 * their customers, and sees each reply with what was looked up for it.
 * Only they see it, and it's free.
 */
export function AgentTryPanel({
  storeId,
  settings,
  className,
}: {
  storeId: string;
  /** Null until the agent is set up: Try waits for the first save. */
  settings: AgentSettings | null;
  className?: string;
}) {
  const name = settings?.name ?? "Temi";
  // Destructured: the hook also returns a ref, which may not be read
  // during render.
  const {
    messages,
    draft,
    setDraft,
    sending,
    send,
    rate,
    newChat,
    customer,
    play,
    bottomRef,
  } = useAgentTry(storeId);
  const composerRef = useRef<AssistantComposerHandle>(null);

  return (
    <section
      aria-label={`Try ${name}`}
      className={cn("flex flex-col rounded-lg border", className)}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3">
        {/* Wide enough for "Try" and the name, so a narrow panel moves
            "Playing" to its own line rather than squeezing these away. */}
        <div className="flex min-w-32 flex-1 items-center gap-2.5">
          <AgentFace
            persona={settings?.persona ?? "woman"}
            size={30}
            className="shrink-0"
          />
          <h2 className="truncate text-sm font-semibold">Try {name}</h2>
        </div>
        {settings && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Playing</span>
            <div className="w-40">
              <AdminCustomerCombobox
                storeId={storeId}
                value={customer?.id ?? ""}
                placeholder="A guest"
                selectedLabel={customer?.name}
                // Near the window's right edge: the list opens leftwards.
                align="end"
                onChange={() => undefined}
                onSelectCustomer={(row) =>
                  play(row ? { id: row.id, name: customerName(row) } : null)
                }
              />
            </div>
            {customer && (
              <button
                type="button"
                aria-label="Play a guest instead"
                onClick={() => play(null)}
                className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
            <button
              type="button"
              aria-label="New chat"
              title="New chat"
              onClick={newChat}
              className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="size-4" />
            </button>
          </div>
        )}
      </div>

      {!settings ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center">
          <p className="text-sm font-medium">Set up {name} to try it</p>
          <p className="max-w-xs text-sm text-muted-foreground">
            Choose a name and who {name} is, then chat with it the way a
            customer would.
          </p>
        </div>
      ) : (
        <>
          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 py-10 text-center">
                <AgentFace persona={settings.persona} size={72} />
                <p className="max-w-xs text-sm text-muted-foreground">
                  Write as {customer ? customer.name : "a customer"} would. Only
                  you see this, and it&apos;s free.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {STARTERS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      className="rounded-full border px-3 py-1.5 text-[13px] text-foreground/80 transition-colors hover:border-primary/40 hover:text-foreground"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {messages.map((m) => (
                  <Fragment key={m.id}>
                    <Message
                      message={m}
                      name={name}
                      persona={settings.persona}
                      onRate={rate}
                    />
                  </Fragment>
                ))}
                {sending && (
                  <div className="flex items-center gap-2.5">
                    <AgentFace persona={settings.persona} size={26} />
                    <span className="assistant-shimmer text-sm">
                      {name} is typing
                    </span>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          <div className="border-t p-3">
            <AssistantComposer
              ref={composerRef}
              value={draft}
              onChange={setDraft}
              onSubmit={() => send()}
              busy={sending}
              placeholder="Write as a customer..."
              leading={false}
            />
          </div>
        </>
      )}
    </section>
  );
}

function Message({
  message,
  name,
  persona,
  onRate,
}: {
  message: TryMessage;
  name: string;
  persona: AgentSettings["persona"];
  onRate: (id: string, rating: "good" | "bad") => void;
}) {
  if (message.role === "customer") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-[18px] rounded-br-md bg-muted px-3.5 py-2 text-sm leading-relaxed">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5">
      <AgentFace persona={persona} size={26} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "whitespace-pre-wrap break-words text-sm leading-relaxed",
            message.isError && "text-muted-foreground",
          )}
        >
          <Linked text={message.content} />
        </p>

        {message.handover && (
          <p className="mt-2 flex items-start gap-2 rounded-md border px-3 py-2 text-[13px]">
            <PiHandWaving className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400" />
            <span>
              {name} would pass this to you: {message.handover.reason}
            </span>
          </p>
        )}

        {!message.isError && (
          <div className="mt-1 flex flex-wrap items-center gap-1 text-muted-foreground">
            {message.toolCalls.length > 0 && (
              <LookedUp name={name} calls={message.toolCalls} />
            )}
            {message.logId && (
              <>
                <button
                  type="button"
                  aria-label="Good reply"
                  aria-pressed={message.rating === "good"}
                  onClick={() => onRate(message.id, "good")}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-md hover:bg-muted hover:text-foreground",
                    message.rating === "good" && "text-primary",
                  )}
                >
                  <ThumbsUp className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Bad reply"
                  aria-pressed={message.rating === "bad"}
                  onClick={() => onRate(message.id, "bad")}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-md hover:bg-muted hover:text-foreground",
                    message.rating === "bad" && "text-destructive",
                  )}
                >
                  <ThumbsDown className="size-3.5" />
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** "What [name] looked up": each tool, what it was asked, and a peek. */
function LookedUp({ name, calls }: { name: string; calls: AgentToolCall[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="-ml-1 flex items-center gap-1 rounded-md px-1 py-1 text-xs hover:text-foreground"
      >
        <ChevronRight
          className={cn("size-3.5 transition-transform", open && "rotate-90")}
        />
        What {name} looked up ({calls.length})
      </button>
      {open && (
        <ul className="mt-1 space-y-1.5 border-l pl-3 text-xs">
          {calls.map((call, i) => (
            <li key={i}>
              <span className="text-foreground">
                {TOOL_LABELS[call.name] ?? call.name}
              </span>
              {toolSummary(call) && <span>: {toolSummary(call)}</span>}
              <details className="mt-0.5">
                <summary className="cursor-pointer select-none">
                  What came back
                </summary>
                <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-muted p-2 font-mono text-[11px] leading-snug">
                  {JSON.stringify(call.result, null, 2)}
                </pre>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Plain text with its URLs as links, as a customer's chat app shows them. */
function Linked({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (!/^https?:\/\//.test(part)) {
          return <Fragment key={i}>{part}</Fragment>;
        }
        // A full stop or comma after a link ends the sentence, not the link.
        const url = part.replace(/[.,!?;:)]+$/, "");
        return (
          <Fragment key={i}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="text-primary underline underline-offset-2"
            >
              {url}
            </a>
            {part.slice(url.length)}
          </Fragment>
        );
      })}
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import ReactMarkdown from "react-markdown";
import { Check, Copy, ThumbsDown, ThumbsUp } from "lucide-react";
import {
  PiChartLineUp,
  PiPackage,
  PiQuestion,
  PiShoppingCart,
  PiUsers,
  PiCalendarCheck,
  PiCalendarDots,
} from "react-icons/pi";
import type { IconType } from "react-icons";
import { cn } from "@/lib/utils";
import { greeting } from "@/shared/lib/greeting";
import PageHeader from "@/shared/ui/page-header";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useAccessibleStores } from "@/features/settings/stores/core/hooks/use-accessible-stores";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import { useAssistantChat } from "../hooks/use-assistant-chat";
import { useAssistantChats } from "../hooks/use-assistant-chats";
import { useAssistantMarkdownComponents } from "../hooks/use-assistant-markdown-components";
import type { AssistantMessage } from "../types/types";
import { AssistantMark } from "./assistant-mark";
import { AssistantChatsPanel } from "./assistant-chats-panel";
import {
  AssistantChatsToggle,
  useAssistantChatsOpen,
} from "./assistant-chats-toggle";
import {
  AssistantComposer,
  type AssistantComposerHandle,
} from "./assistant-composer";

type Suggestion = {
  label: string;
  icon: IconType;
  /** Asked straight away. */
  question?: string;
  /** Put in the box to finish instead. */
  prefill?: string;
  permission?: string;
};

// What the assistant can read depends on the role, so only offer what it
// can answer (the backend's tool access uses the same permissions).
const SUGGESTIONS: Suggestion[] = [
  {
    label: "Sales this week",
    icon: PiChartLineUp,
    question: "How are sales this week compared with last week?",
    permission: "analytics.read",
  },
  {
    label: "Running low",
    icon: PiPackage,
    question: "Which products are running low on stock?",
    permission: "inventory.read",
  },
  {
    label: "Top customers",
    icon: PiUsers,
    question: "Who are my best customers?",
    permission: "analytics.read",
  },
  {
    label: "Latest orders",
    icon: PiShoppingCart,
    question: "Show me my latest orders.",
    permission: "orders.read",
  },
  { label: "How do I...", icon: PiQuestion, prefill: "How do I " },
];

// A store that takes bookings is asked about them first.
const BOOKING_SUGGESTIONS: Suggestion[] = [
  {
    label: "Today's bookings",
    icon: PiCalendarCheck,
    question: "What bookings do I have today?",
    permission: "bookings.appointments.read",
  },
  {
    label: "Bookings this month",
    icon: PiCalendarDots,
    question: "How are bookings doing this month?",
    permission: "bookings.appointments.read",
  },
];

const DISCLAIMER =
  "The AI Assistant reads your store's data and can still be wrong. Check figures that matter.";

/**
 * The AI Assistant's page: chats down the left (from lg), the
 * conversation beside them. Empty, it's a welcome: the mark, a greeting
 * and one box to ask in. Once there's a conversation, it reads like a
 * document: questions on the right, answers in a calm column, the box
 * docked below.
 *
 * The open chat is in the address (`?chat=`), so a refresh or Back keeps
 * it. Without one it's a new chat, saved with its first answer.
 *
 * `?q=` (from Overview's "Ask your AI Assistant") starts a new chat with
 * that question as soon as the page is ready, then leaves the address so a
 * refresh doesn't ask it twice.
 */
export function AssistantPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const { activeStoreId, currentLocation } = useStoreScope();
  const { data: stores = [], isSuccess: storesLoaded } = useAccessibleStores();
  const { permissions } = useAuthPermissions();
  const { bookingsEnabled } = useBookingsEnabled();
  const composerRef = useRef<AssistantComposerHandle>(null);
  // Whether the chats column is showing, remembered on this device. Its
  // own button beside the title hides it; one at the top of the
  // conversation brings it back.
  const [chatsOpen, setChatsOpen] = useAssistantChatsOpen();

  const storeName = stores.find((s) => s.id === activeStoreId)?.name;
  const chatId = searchParams.get("chat") ?? undefined;
  const openChat = (id?: string) =>
    router.replace(id ? `/assistant?chat=${id}` : "/assistant", {
      scroll: false,
    });

  const {
    messages,
    draft,
    setDraft,
    isSending,
    isStreaming,
    isLoadingHistory,
    bottomRef,
    sendMessage,
    sendFeedback,
    startNewChat,
  } = useAssistantChat({
    storeId: activeStoreId ?? undefined,
    locationId: currentLocation?.id,
    chatId,
    onChatSaved: openChat,
    // Expired, or from another store: start a new chat instead.
    onChatMissing: () => openChat(),
  });
  const { data: chats = [] } = useAssistantChats(activeStoreId ?? undefined);

  const newChat = () => {
    startNewChat();
    if (chatId) router.push("/assistant", { scroll: false });
    requestAnimationFrame(() => composerRef.current?.focus());
  };

  const markdownComponents = useAssistantMarkdownComponents((href) =>
    router.push(href),
  );

  const pendingQuestion = useRef(searchParams.get("q"));
  useEffect(() => {
    const question = pendingQuestion.current;
    if (!question || isLoadingHistory || !activeStoreId) return;
    pendingQuestion.current = null;
    router.replace("/assistant", { scroll: false });
    sendMessage(question);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoadingHistory, activeStoreId]);

  const suggestions = [
    ...(bookingsEnabled ? BOOKING_SUGGESTIONS : []),
    ...SUGGESTIONS,
  ]
    .filter((s) => !s.permission || permissions.includes(s.permission))
    .slice(0, 4);

  const pick = (s: Suggestion) => {
    if (s.question) {
      sendMessage(s.question);
      return;
    }
    setDraft(s.prefill ?? "");
    requestAnimationFrame(() => composerRef.current?.focus());
  };

  const busy = isSending || isStreaming;
  const isEmpty =
    !isLoadingHistory && messages.length === 0 && !pendingQuestion.current;

  // Blank while the conversation loads, rather than flashing the welcome
  // or an empty conversation. Someone with no store at all gets the
  // welcome (asking then says to pick a store).
  const loading = isLoadingHistory && !(storesLoaded && stores.length === 0);

  const composer = (className?: string) => (
    <AssistantComposer
      ref={composerRef}
      value={draft}
      onChange={setDraft}
      onSubmit={() => sendMessage()}
      busy={busy}
      autoFocus
      className={className}
    />
  );

  return (
    // The window less the top bar (44px) and the admin's padding around
    // pages (22px above; 80px below on phones for the tab bar, 24px from
    // md), so the box stays docked at the bottom of the screen.
    // From lg it also tucks into the admin's left padding, so the chats
    // sit close to the sidebar. The conversation is centred in the space
    // beside them, and stays centred when they're hidden.
    <div className="flex h-[calc(100dvh-146px)] md:h-[calc(100dvh-90px)] lg:-ml-3">
      {chatsOpen && (
        <AssistantChatsPanel
          chats={chats}
          activeId={chatId}
          onNewChat={newChat}
          onSelect={(id) => {
            if (id !== chatId) {
              router.push(`/assistant?chat=${id}`, { scroll: false });
            }
          }}
          onHide={() => setChatsOpen(false)}
          className="hidden lg:flex"
        />
      )}

      <div
        className={cn(
          "relative flex min-w-0 flex-1 flex-col",
          chatsOpen && "lg:pl-6",
        )}
      >
        {!chatsOpen && (
          <div className="absolute left-0 top-0 z-10 hidden lg:block">
            <AssistantChatsToggle
              open={false}
              onToggle={() => setChatsOpen(true)}
            />
          </div>
        )}
        {loading ? null : isEmpty ? (
          <div className="no-scrollbar flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-1 pb-6">
            <div className="flex w-full max-w-[720px] flex-col items-center">
              <AssistantMark
                variant="hero"
                size={96}
                className="animate-in fade-in zoom-in-90 duration-700"
              />
              <h1 className="mt-9 text-center text-[30px] font-semibold leading-tight tracking-[-0.02em] text-foreground animate-in fade-in slide-in-from-bottom-2 duration-500 sm:text-[38px]">
                {greeting(session?.user?.firstName)}
              </h1>
              <p className="mt-2.5 text-center text-[15px] text-muted-foreground animate-in fade-in duration-700">
                What would you like to know about{" "}
                {storeName ? (
                  <span className="text-foreground">{storeName}</span>
                ) : (
                  "your store"
                )}
                ?
              </p>

              {composer(
                "mt-10 w-full animate-in fade-in slide-in-from-bottom-3 duration-700",
              )}

              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => pick(s)}
                    className="group inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-[13px] text-foreground/80 transition-colors hover:border-primary/40 hover:text-foreground"
                  >
                    <s.icon className="size-4 text-muted-foreground transition-colors group-hover:text-primary" />
                    {s.label}
                  </button>
                ))}
              </div>

              <p className="mt-12 text-center text-xs text-muted-foreground/80">
                {DISCLAIMER}
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* From lg the chats column carries the title. */}
            <div className="lg:hidden">
              <PageHeader title="AI Assistant" />
            </div>

            <div
              data-assistant-scroll
              className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto"
            >
              {/* An answer sits close under its question; turns are
                  further apart, so each question and answer read as a
                  pair. */}
              <div className="mx-auto flex w-full max-w-[760px] flex-col px-1 pb-10 pt-2">
                {messages.map((message, index) => (
                  <MessageRow
                    key={message.id}
                    message={message}
                    live={isStreaming && index === messages.length - 1}
                    markdownComponents={markdownComponents}
                    onFeedback={sendFeedback}
                    className={
                      index === 0
                        ? undefined
                        : message.role === "assistant"
                          ? "mt-3"
                          : "mt-8"
                    }
                  />
                ))}

                {isSending && (
                  <div className="mt-3 flex items-center gap-3.5">
                    <AssistantMark size={26} thinking />
                    <span className="assistant-shimmer text-[15px]">
                      Thinking
                    </span>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>
              {/* Answers fade out under the box rather than end at a line. */}
              <div
                aria-hidden
                className="pointer-events-none sticky bottom-0 h-8 bg-gradient-to-t from-card to-transparent"
              />
            </div>

            <div className="mx-auto w-full max-w-[760px] shrink-0 pt-2">
              {composer()}
              <p className="mt-2.5 text-center text-xs text-muted-foreground/80">
                {DISCLAIMER}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function MessageRow({
  message,
  live,
  markdownComponents,
  onFeedback,
  className,
}: {
  message: AssistantMessage;
  /** This answer is still arriving. */
  live: boolean;
  markdownComponents: ReturnType<typeof useAssistantMarkdownComponents>;
  onFeedback: (messageId: string, rating: "good" | "bad") => void;
  className?: string;
}) {
  if (message.role === "user") {
    return (
      <div className={cn("flex justify-end", className)}>
        <div className="max-w-[80%] whitespace-pre-wrap break-words rounded-[20px] rounded-br-md bg-muted px-4 py-2.5 text-[15px] leading-relaxed text-foreground">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex gap-3.5", className)}>
      <AssistantMark size={26} thinking={live} className="mt-px" />
      <div className="min-w-0 flex-1">
        {message.isError ? (
          <p className="text-[15px] leading-[1.7] text-muted-foreground">
            {message.content}
          </p>
        ) : (
          <div className="break-words text-[15px] leading-[1.7] text-foreground">
            <ReactMarkdown components={markdownComponents}>
              {message.content}
            </ReactMarkdown>
          </div>
        )}

        {!message.isError && !live && (
          <MessageActions message={message} onFeedback={onFeedback} />
        )}
      </div>
    </div>
  );
}

function MessageActions({
  message,
  onFeedback,
}: {
  message: AssistantMessage;
  onFeedback: (messageId: string, rating: "good" | "bad") => void;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked: nothing to show.
    }
  };

  const button =
    "flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-muted hover:text-foreground";

  return (
    <div className="-ml-1.5 mt-2 flex items-center gap-0.5 text-muted-foreground">
      <button
        type="button"
        aria-label={copied ? "Copied" : "Copy answer"}
        onClick={copy}
        className={button}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      </button>
      {/* Restored turns carry their logId, so they can still be rated. */}
      {message.logId && (
        <>
          <button
            type="button"
            aria-label="Good answer"
            aria-pressed={message.feedback === "good"}
            onClick={() => onFeedback(message.id, "good")}
            className={cn(
              button,
              message.feedback === "good" && "text-primary",
            )}
          >
            <ThumbsUp className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Bad answer"
            aria-pressed={message.feedback === "bad"}
            onClick={() => onFeedback(message.id, "bad")}
            className={cn(
              button,
              message.feedback === "bad" && "text-destructive",
            )}
          >
            <ThumbsDown className="size-4" />
          </button>
        </>
      )}
    </div>
  );
}

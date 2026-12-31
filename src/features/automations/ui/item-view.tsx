"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { AssistantMark } from "@/features/assistant/ui/assistant-mark";
import { apiMessage } from "@/features/pipeline/hooks/use-pipeline";
import { whatsappNumber } from "@/features/pipeline/ui/customer-panel";
import {
  formatShortDay,
  lagosDayOf,
} from "@/features/pipeline/utils/follow-up-dates";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";
import { Skeleton } from "@/shared/ui/skeleton";
import { Textarea } from "@/shared/ui/textarea";
import { useDone } from "@/shared/hooks/use-done";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  useAutomationMutations,
  useOpenedItem,
} from "../hooks/use-automations";
import type {
  Channel,
  ItemAction,
  RuleKey,
  WaitingItem,
} from "../types/automations.type";
import type { Finished } from "./waiting-panel";

const MIN_PHONE_DIGITS = 10;

/**
 * One thing waiting: what it saw, the message ready to change and send,
 * and the buttons. WhatsApps are sent by the person from their own
 * WhatsApp, so it asks whether it went.
 */
export function ItemView({
  storeId,
  rule,
  item,
  place,
  onBack,
  onFinished,
}: {
  storeId: string;
  rule: RuleKey;
  item: WaitingItem;
  place: { at: number; of: number };
  onBack?: () => void;
  onFinished: (result: Finished) => void;
}) {
  const { fromMinor } = useFormatMoney();
  const { act, savePhone } = useAutomationMutations(storeId);
  const { isDone, show } = useDone();
  const [phone, setPhone] = useState(item.phone);
  const [typed, setTyped] = useState("");
  // Null until they switch it: then the backend's choice stands.
  const [via, setVia] = useState<Channel | null>(null);
  const [edited, setEdited] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [doing, setDoing] = useState<ItemAction | null>(null);

  const supplier = rule === "stock";
  const quiet = rule === "quiet";
  const channel = via ?? item.channel;
  const opened = useOpenedItem(storeId, rule, item.id, via);
  const message = edited ?? opened.data?.message ?? "";
  const needsNumber = !quiet && !channel;
  const title = supplier ? "Top sellers are running out" : item.name;

  const run = (action: ItemAction) => {
    setDoing(action);
    act.mutate(
      {
        rule,
        action,
        items: [{ id: item.id, step: item.step }],
        ...(action === "email" || action === "sent"
          ? { message: message.trim() }
          : {}),
      },
      {
        onSuccess: ({ done, failed }) => {
          if (failed.length || !done.length) {
            toast.error(failed[0]?.message ?? "That didn’t work. Try again.");
            return;
          }
          const result = {
            skipped: action === "skip" || action === "keep",
            actionId: done[0].actionId,
          };
          if (result.skipped) onFinished(result);
          else show(() => onFinished(result));
        },
        onError: (err) =>
          toast.error(apiMessage(err, "That didn’t work. Try again.")),
      },
    );
  };
  const busy = act.isPending || isDone;
  const switchTo = (to: Channel) => {
    setVia(to);
    setEdited(null);
    setAsking(false);
  };

  const digits = typed.replace(/\D/g, "");
  const saveNumber = () => {
    const done = () => {
      setPhone(typed.trim());
      switchTo("whatsapp");
    };
    // Someone who isn't a customer yet has nowhere to keep it.
    if (!item.customerId) return done();
    savePhone.mutate(
      { customerId: item.customerId, phone: typed.trim() },
      {
        onSuccess: done,
        onError: (err) =>
          toast.error(apiMessage(err, "The number didn’t save. Try again.")),
      },
    );
  };

  const number = supplier ? "" : (whatsappNumber(phone) ?? "");
  const chat = `https://wa.me/${number}?text=${encodeURIComponent(message.trim())}`;
  const first = item.name.split(" ")[0];
  const about = [
    item.item,
    item.amountMinor ? fromMinor(item.amountMinor, item.currency) : null,
  ]
    .filter(Boolean)
    .join(", ");
  const link = item.dealId
    ? { href: `/sales/pipeline/${item.dealId}`, label: "Open the deal" }
    : rule === "invoice"
      ? { href: `/sales/invoices/${item.id}`, label: "Open the invoice" }
      : null;

  return (
    <>
      <SheetHeader className="shrink-0 border-b px-4 pt-6 pb-4">
        <div className="flex items-start gap-2 pr-8">
          {onBack && (
            <button
              type="button"
              aria-label="Back to the list"
              onClick={onBack}
              className="-mt-0.5 -ml-1.5 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="size-[18px]" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <SheetTitle className="text-[17px]">{title}</SheetTitle>
            <SheetDescription className="mt-0.5">{about}</SheetDescription>
          </div>
          {place.of > 1 && (
            <span className="pt-0.5 text-sm whitespace-nowrap text-muted-foreground">
              {place.at} of {place.of}
            </span>
          )}
        </div>
      </SheetHeader>
      {place.of > 1 && (
        <div aria-hidden className="-mt-px h-[3px] shrink-0 bg-border">
          <div
            className="h-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${((place.at - 1) / place.of) * 100}%` }}
          />
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
        {opened.isPending ? (
          <Waiting quiet={quiet} />
        ) : opened.isError ? (
          <p className="text-[15px]">
            {apiMessage(opened.error, "This didn’t load. Try again.")}
          </p>
        ) : (
          <ol>
            {opened.data.trail.map((t) => (
              <li key={t.text} className="relative pb-5 pl-12 text-[15px]">
                <span
                  aria-hidden
                  className="absolute top-1.5 left-3 size-2.5 rounded-full bg-primary"
                />
                <span
                  aria-hidden
                  className="absolute top-4 -bottom-1.5 left-[16.25px] w-[1.5px] bg-primary/30"
                />
                <span className="block text-sm text-muted-foreground">
                  {t.at ? formatShortDay(lagosDayOf(t.at)) : "Now"}
                </span>
                {t.text}
              </li>
            ))}
            <li className="relative min-h-[34px] pl-12">
              <span
                aria-hidden
                className="absolute top-0 left-0 flex size-[34px] items-center justify-center rounded-[9px] bg-primary/10"
              >
                <AssistantMark size={20} />
              </span>
              <div className="pt-1.5 text-[15px] font-semibold">
                {quiet
                  ? "Shall I close this deal?"
                  : needsNumber
                    ? `Add a number for ${first}, and the message is ready to send`
                    : supplier
                      ? "This order is ready for your supplier"
                      : `${opened.data.ai ? "AI wrote this" : "Here’s the"} ${
                          channel === "email" ? "email" : "WhatsApp"
                        }`}
              </div>
              {quiet && (
                <p className="mt-1.5 text-[15px] text-muted-foreground">
                  It moves to Lost. You can reopen it at any time.
                </p>
              )}
              {needsNumber && (
                <div className="mt-3">
                  <Label
                    htmlFor="automation-phone"
                    className="text-sm font-normal text-muted-foreground"
                  >
                    WhatsApp number
                  </Label>
                  <Input
                    id="automation-phone"
                    type="tel"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    placeholder="0803 000 0000"
                    className="mt-1.5"
                  />
                </div>
              )}
              {supplier && !!item.lines?.length && (
                <ul className="mt-2 divide-y rounded-lg border text-sm">
                  {item.lines.map((l) => (
                    <li
                      key={l.variantId}
                      className="flex items-baseline justify-between gap-3 px-3 py-2.5"
                    >
                      <span className="min-w-0 font-medium">{l.name}</span>
                      <span className="shrink-0 text-muted-foreground tabular-nums">
                        {l.left} left, {l.sold} sold in 30 days
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {!quiet && !needsNumber && (
                <Textarea
                  aria-label="Message"
                  value={message}
                  onChange={(e) => setEdited(e.target.value)}
                  disabled={busy}
                  className="mt-2.5 min-h-36 text-[15px] leading-relaxed md:text-[15px]"
                />
              )}
              <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {!quiet && channel === "email" && phone && (
                  <TextButton onClick={() => switchTo("whatsapp")}>
                    Send a WhatsApp instead
                  </TextButton>
                )}
                {!quiet && channel === "whatsapp" && item.email && (
                  <TextButton onClick={() => switchTo("email")}>
                    Send an email instead
                  </TextButton>
                )}
                {link && (
                  <Link
                    href={link.href}
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {link.label}
                  </Link>
                )}
              </div>
            </li>
          </ol>
        )}
      </div>

      <SheetFooter className="mt-0 shrink-0 flex-row items-center justify-end gap-2 border-t px-4 py-4">
        {asking ? (
          <>
            <span className="mr-auto text-[15px] font-medium">
              Did you send it?
            </span>
            <Button
              variant="clean"
              disabled={busy}
              onClick={() => setAsking(false)}
            >
              Not yet
            </Button>
            <Button
              onClick={() => run("sent")}
              isLoading={act.isPending}
              isDone={isDone}
              busyLabel="Saving"
              doneLabel="Saved"
            >
              Yes, sent
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="clean"
              disabled={busy}
              isLoading={
                act.isPending && (doing === "skip" || doing === "keep")
              }
              onClick={() => run(quiet ? "keep" : "skip")}
            >
              {quiet ? "Keep it open" : "Skip"}
            </Button>
            {quiet ? (
              <Button
                disabled={act.isPending && doing !== "close"}
                onClick={() => run("close")}
                isLoading={act.isPending && doing === "close"}
                isDone={isDone}
                busyLabel="Closing"
                doneLabel="Closed"
              >
                Close it
              </Button>
            ) : needsNumber ? (
              <Button
                disabled={digits.length < MIN_PHONE_DIGITS}
                isLoading={savePhone.isPending}
                onClick={saveNumber}
              >
                Save number
              </Button>
            ) : channel === "email" ? (
              <Button
                disabled={
                  !message.trim() || (act.isPending && doing !== "email")
                }
                onClick={() => run("email")}
                isLoading={act.isPending && doing === "email"}
                isDone={isDone}
                busyLabel="Sending"
                doneLabel="Sent"
              >
                Send email
              </Button>
            ) : message.trim() ? (
              <Button asChild>
                <a
                  href={chat}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setAsking(true)}
                >
                  Open WhatsApp
                </a>
              </Button>
            ) : (
              <Button disabled>Open WhatsApp</Button>
            )}
          </>
        )}
      </SheetFooter>
    </>
  );
}

function TextButton(props: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className="cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline"
    />
  );
}

/** While the message is being written. */
function Waiting({ quiet }: { quiet: boolean }) {
  return (
    <div role="status" className="space-y-5 pl-12">
      <Skeleton className="h-9 w-3/5" />
      <Skeleton className="h-9 w-2/5" />
      <div className="relative">
        <span
          aria-hidden
          className="absolute top-0 -left-12 flex size-[34px] items-center justify-center rounded-[9px] bg-primary/10"
        >
          <AssistantMark size={20} thinking />
        </span>
        <span className="assistant-shimmer inline-block pt-1.5 text-[15px] font-semibold">
          {quiet ? "Looking at the deal" : "Writing the message"}
        </span>
        {!quiet && <Skeleton className="mt-3 h-36 w-full" />}
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Textarea } from "@/shared/ui/textarea";
import { SectionHeading } from "@/shared/ui/section-heading";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { agentPaths } from "../agent-paths";
import {
  useAgentSettings,
  useSaveAgentSettings,
} from "../hooks/use-agent-settings";
import { useAgentKnows } from "../hooks/use-agent-overview";
import {
  useAgentQuestions,
  useSkipAgentQuestion,
  useTeachAgent,
} from "../hooks/use-agent-questions";
import type { AgentKnows, AgentQuestion, AgentSettings } from "../types/agent";
import { AgentTryPanel } from "./agent-try-panel";

/**
 * Train: the questions the agent couldn't answer (answer once and it
 * knows), what it should know in the merchant's words, what it already
 * sees in the store (with the gaps), and a chat to try it.
 */
export function AgentTrainPage() {
  const { activeStoreId } = useStoreScope();
  const storeId = activeStoreId as string;
  const { data: settings } = useAgentSettings(storeId);
  const { data: knows } = useAgentKnows(storeId);
  const { data: questions } = useAgentQuestions(settings ? storeId : undefined);
  const name = settings?.name ?? "Temi";

  return (
    <div>
      <PageHeader title="Train" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {settings && questions && questions.questions.length > 0 && (
            <Unanswered
              storeId={storeId}
              name={name}
              questions={questions.questions}
              total={questions.total}
            />
          )}
          {/* Keyed to what's saved, so the box starts again from it after
              a save or a store switch. */}
          <KnowledgeForm
            key={`${storeId}:${settings?.updatedAt ?? "new"}`}
            storeId={storeId}
            settings={settings ?? null}
          />
          {knows && <WhatItSees name={name} knows={knows} />}
        </div>
        {/* Level with the page as it scrolls, so a change can be tried
            straight after saving it. */}
        <AgentTryPanel
          storeId={storeId}
          settings={settings ?? null}
          className="h-[560px] lg:sticky lg:top-16 lg:col-span-5 lg:h-[calc(100dvh-180px)]"
        />
      </div>
    </div>
  );
}

function KnowledgeForm({
  storeId,
  settings,
}: {
  storeId: string;
  settings: AgentSettings | null;
}) {
  const name = settings?.name ?? "Temi";
  const saved = useDone();
  const save = useSaveAgentSettings();
  const [text, setText] = useState(settings?.knowledge ?? "");
  const changed = text.trim() !== (settings?.knowledge ?? "").trim();

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <SectionHeading>What {name} should know</SectionHeading>
      <Textarea
        rows={9}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={8000}
        disabled={!settings}
        placeholder={
          "Returns: within 7 days, unused and in the box.\nDelivery: Lagos 1–2 days, other states 3–5 days.\nPayment: card, or transfer before dispatch.\nWe don't do pay on delivery outside Lagos.\nSizes: our Twin duvet is for a 3x6 bed, our King for a 6x6 bed."
        }
      />
      <p className="text-xs text-muted-foreground">
        Your rules and product details, in your own words: returns, delivery,
        which size fits which bed. {name} answers from this, and never makes
        them up.
      </p>
      {settings ? (
        <Button
          type="button"
          disabled={!changed || save.isPending}
          isLoading={save.isPending}
          busyLabel="Saving"
          doneLabel="Saved"
          isDone={saved.isDone}
          onClick={() =>
            save.mutate(
              {
                storeId,
                name: settings.name,
                persona: settings.persona,
                tone: settings.tone,
                voice: settings.voice,
                greeting: settings.greeting,
                ownerReference: settings.ownerReference,
                knowledge: text.trim(),
              },
              { onSuccess: () => saved.show() },
            )
          }
        >
          Save
        </Button>
      ) : (
        <p className="text-sm">
          <Link href={agentPaths.settings} className="text-primary underline">
            Set up {name}
          </Link>{" "}
          first.
        </p>
      )}
    </div>
  );
}

const SHOWN = 3;

/**
 * The questions the agent passed on for want of an answer, and the replies
 * rated bad, most asked first. An answer goes into what it should know,
 * under the question, so it answers next time.
 */
function Unanswered({
  storeId,
  name,
  questions,
  total,
}: {
  storeId: string;
  name: string;
  questions: AgentQuestion[];
  total: number;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? questions : questions.slice(0, SHOWN);

  return (
    <div className="rounded-lg border p-4">
      <SectionHeading>
        Questions {name} couldn&apos;t answer ({total})
      </SectionHeading>
      <p className="text-sm text-muted-foreground">
        Answer once and {name} uses it from then on. Answers are added to What{" "}
        {name} should know.
      </p>
      <ul className="mt-2 divide-y">
        {shown.map((q) => (
          <QuestionRow
            key={q.logIds[0]}
            storeId={storeId}
            name={name}
            question={q}
          />
        ))}
      </ul>
      {!all && questions.length > SHOWN && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="-ml-2 mt-1"
          onClick={() => setAll(true)}
        >
          Show {questions.length - SHOWN} more
        </Button>
      )}
    </div>
  );
}

function QuestionRow({
  storeId,
  name,
  question: q,
}: {
  storeId: string;
  name: string;
  question: AgentQuestion;
}) {
  const [answer, setAnswer] = useState("");
  const teach = useTeachAgent(storeId);
  const skip = useSkipAgentQuestion(storeId);
  const busy = teach.isPending || skip.isPending;

  return (
    <li className="space-y-2 py-4">
      <div className="space-y-0.5">
        <p className="text-sm font-medium">{q.question}</p>
        <p className="text-xs text-muted-foreground">
          Asked {q.asked === 1 ? "once" : `${q.asked} times`} ·{" "}
          {q.why === "bad_reply"
            ? "you rated the reply bad"
            : `${name} passed it to you`}{" "}
          · {formatDistanceToNow(new Date(q.lastAskedAt), { addSuffix: true })}
        </p>
        {q.reply && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {name} said: {q.reply}
          </p>
        )}
      </div>
      <Textarea
        rows={2}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        maxLength={2000}
        placeholder="The answer, as you'd tell a customer"
        aria-label={`Answer: ${q.question}`}
      />
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => skip.mutate(q.logIds)}
        >
          Skip
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={!answer.trim() || busy}
          onClick={() =>
            teach.mutate(
              { logIds: q.logIds, question: q.question, answer },
              { onSuccess: () => toast.success(`${name} knows it now`) },
            )
          }
        >
          Teach {name}
        </Button>
      </div>
    </li>
  );
}

/**
 * What the agent can answer from, row by row, each linking to where it's
 * set. A gap is said plainly: with no delivery options, it can't quote a
 * delivery fee. A store that takes bookings sees its services; one that
 * only takes bookings sees nothing about products, delivery or pickup.
 */
function WhatItSees({ name, knows }: { name: string; knows: AgentKnows }) {
  const plural = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;
  const bookings = knows.services != null;
  const bookingsOnly = bookings && knows.products === 0;
  type Row = { label: string; value: string; gap?: string; href: string };
  const services: Row[] = bookings
    ? [
        {
          label: "Services, prices and free times",
          value: plural(
            knows.services ?? 0,
            "service to book",
            "services to book",
          ),
          gap:
            knows.services === 0
              ? `No services, so ${name} can't answer about bookings`
              : undefined,
          href: "/bookings/services",
        },
      ]
    : [];
  const productRows: Row[] = [
    {
      label: "Products, prices and stock",
      value: plural(
        knows.products,
        "product on your website",
        "products on your website",
      ),
      gap:
        knows.products === 0
          ? `No products on your website, so ${name} has nothing to sell`
          : undefined,
      href: "/products",
    },
    {
      label: "Delivery",
      value: plural(
        knows.deliveryOptions,
        "delivery option",
        "delivery options",
      ),
      gap:
        knows.deliveryOptions === 0
          ? `No delivery options, so ${name} can't quote a delivery fee`
          : undefined,
      href: "/settings/shipping",
    },
    {
      label: "Pickup",
      value:
        knows.pickupPoints > 0
          ? plural(knows.pickupPoints, "pickup point", "pickup points")
          : "No pickup points",
      href: "/settings/shipping",
    },
  ];
  const rows: Row[] = [
    ...services,
    ...(bookingsOnly ? [] : productRows),
    {
      label: "Payment",
      value: knows.paymentMethods.join(", ") || "None",
      gap:
        knows.paymentMethods.length === 0
          ? "No payment methods at checkout"
          : knows.paymentMethods.includes("Bank transfer") && !knows.bankDetails
            ? "Bank transfer is on, but there are no bank details to share"
            : undefined,
      href: "/settings/payment-methods",
    },
    {
      label: "Website",
      value: knows.website ?? "No website address",
      gap: knows.website
        ? undefined
        : `No website address, so ${name} can't send ${bookingsOnly ? "booking" : "product or checkout"} links`,
      href: "/settings/domains",
    },
  ];

  return (
    <div className="rounded-lg border p-4">
      <SectionHeading>What {name} sees in your store</SectionHeading>
      <ul className="-mx-2 mt-1">
        {rows.map((row) => (
          <li key={row.label}>
            <Link
              href={row.href}
              className="flex items-center gap-3 rounded-md px-2 py-3 transition-colors hover:bg-muted/60"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{row.label}</p>
                <p
                  className={cn(
                    "truncate text-sm",
                    row.gap
                      ? "text-amber-700 dark:text-amber-400"
                      : "text-muted-foreground",
                  )}
                >
                  {row.gap ?? row.value}
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

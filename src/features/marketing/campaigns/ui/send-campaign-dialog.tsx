"use client";

import Link from "next/link";
import { format, isValid, parseISO } from "date-fns";
import { AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { EMAIL_CREDIT_COST } from "@/features/marketing/credits/types/credits.types";

/** Send it now, or at a set moment (ISO). */
export type SendPlan = { kind: "now" } | { kind: "schedule"; at: string };

type Props = {
  /** Open while there's a plan to confirm. */
  plan: SendPlan | null;
  onClose: () => void;
  onConfirm: (plan: SendPlan) => void;
  pending: boolean;
  /** The subject as it will go out. */
  subject: string;
  /** No subject has been written yet. */
  untitled: boolean;
  audienceLabel: string;
  /** People in the audience; undefined while counting. */
  people: number | undefined;
  /** The company's credit balance; undefined while loading. */
  credits: number | undefined;
  /** The details form has changes that get saved first. */
  unsaved: boolean;
  /** What's missing from the email. */
  problems: string[];
};

const count = (n: number) => n.toLocaleString();

function when(iso: string) {
  const d = parseISO(iso);
  return isValid(d) ? format(d, "EEEE d MMMM yyyy 'at' h:mm a") : iso;
}

/**
 * The last look before a campaign goes out, or is booked to: what it's
 * called, who gets it and what it costs.
 */
export function SendCampaignDialog({
  plan,
  onClose,
  onConfirm,
  pending,
  subject,
  untitled,
  audienceLabel,
  people,
  credits,
  unsaved,
  problems,
}: Props) {
  const now = plan?.kind !== "schedule";
  const needed =
    people === undefined ? undefined : people * EMAIL_CREDIT_COST;
  const short =
    needed !== undefined && credits !== undefined && credits < needed;
  const nobody = people === 0;
  // Sending now needs people and credits now. A scheduled send checks
  // when it's due, and goes back to draft if either is still missing, so
  // booking one only warns.
  const blocked = people === undefined || (now && (nobody || short));

  const warnings = [
    ...(untitled ? ["There's no subject line yet."] : []),
    ...problems,
    ...(!now && nobody
      ? [
          "Nobody is in this audience yet. If that's still so when it's due, it goes back to draft.",
        ]
      : []),
    ...(!now && short
      ? [
          `You have ${count(credits ?? 0)} credits. Top up before it's due, or it goes back to draft.`,
        ]
      : []),
  ];

  return (
    <AlertDialog
      open={!!plan}
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {now ? "Send this campaign now?" : "Schedule this campaign?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {plan?.kind === "schedule"
              ? `It goes out on ${when(plan.at)}. You can unschedule it until then.`
              : "It goes out straight away. You can't undo this."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <dl className="divide-y text-sm">
          <Row label="Subject">{subject}</Row>
          <Row label="Send to">{audienceLabel}</Row>
          <Row label="People">
            {people === undefined ? "Counting…" : count(people)}
          </Row>
          <Row label="Credits">
            {needed === undefined
              ? "—"
              : now
                ? count(needed)
                : `${count(needed)}, taken when it sends`}
            {credits !== undefined && (
              <span className="text-muted-foreground">
                {" "}
                · you have {count(credits)}
              </span>
            )}
          </Row>
        </dl>

        {unsaved && (
          <p className="text-sm text-muted-foreground">
            Your changes to the details are saved first.
          </p>
        )}

        {warnings.length > 0 && (
          <div className="space-y-1.5 rounded-md bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
            <p className="flex items-center gap-2 font-medium">
              <AlertTriangle className="size-4" />
              Check before it goes
            </p>
            <ul className="list-disc space-y-0.5 pl-6">
              {warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {now && nobody && (
          <p className="text-sm text-destructive">
            Nobody to send to yet: no subscribers or customers who agreed to
            marketing emails.
          </p>
        )}
        {now && short && (
          <p className="text-sm text-destructive">
            Not enough credits to send this.{" "}
            <Link
              href="/marketing/credits"
              className="font-medium underline underline-offset-4"
            >
              Buy credits
            </Link>
          </p>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button
            onClick={() => plan && onConfirm(plan)}
            disabled={blocked || pending}
            isLoading={pending}
          >
            {now ? "Send now" : "Schedule"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words">{children}</dd>
    </div>
  );
}

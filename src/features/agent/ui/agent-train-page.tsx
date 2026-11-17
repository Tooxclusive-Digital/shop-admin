"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { SectionHeading } from "@/shared/ui/section-heading";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  useAgentSettings,
  useSaveAgentSettings,
} from "../hooks/use-agent-settings";
import { useAgentKnows } from "../hooks/use-agent-overview";
import type { AgentKnows, AgentSettings } from "../types/agent";
import { AgentTryPanel } from "./agent-try-panel";

/**
 * Train: what the agent should know in the merchant's words, what it
 * already sees in the store (with the gaps), and a chat to try it.
 */
export function AgentTrainPage() {
  const { activeStoreId } = useStoreScope();
  const storeId = activeStoreId as string;
  const { data: settings } = useAgentSettings(storeId);
  const { data: knows } = useAgentKnows(storeId);
  const name = settings?.name ?? "Temi";

  return (
    <div>
      <PageHeader title="Train" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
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
          "Returns: within 7 days, unused and in the box.\nDelivery: Lagos 1–2 days, other states 3–5 days.\nPayment: card, or transfer before dispatch.\nWe don't do pay on delivery outside Lagos."
        }
      />
      <p className="text-xs text-muted-foreground">
        Your rules, in your own words. {name} answers questions about them from
        this, and never makes them up.
      </p>
      {settings ? (
        <Button
          type="button"
          disabled={!changed || save.isPending}
          onClick={() =>
            save.mutate({
              storeId,
              name: settings.name,
              persona: settings.persona,
              tone: settings.tone,
              voice: settings.voice,
              greeting: settings.greeting,
              ownerReference: settings.ownerReference,
              knowledge: text.trim(),
            })
          }
        >
          Save
        </Button>
      ) : (
        <p className="text-sm">
          <Link href="/temi/settings" className="text-primary underline">
            Set up {name}
          </Link>{" "}
          first.
        </p>
      )}
    </div>
  );
}

/**
 * What the agent can answer from, row by row, each linking to where it's
 * set. A gap is said plainly: with no delivery options, it can't quote a
 * delivery fee.
 */
function WhatItSees({ name, knows }: { name: string; knows: AgentKnows }) {
  const plural = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;
  const rows: Array<{
    label: string;
    value: string;
    gap?: string;
    href: string;
  }> = [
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
        : `No website address, so ${name} can't send product or checkout links`,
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

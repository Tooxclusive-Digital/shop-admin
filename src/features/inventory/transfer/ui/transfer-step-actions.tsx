"use client";

import { useState } from "react";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import type { TransferListItem } from "../types/transfer.type";
import { useTransferAbilities } from "../hooks/use-transfer-steps";
import { TransferReasonModal } from "./transfer-reason-modal";

const href = (id: string, page: string) => `/inventory/transfers/${id}/${page}`;

/**
 * A transfer's next steps for this person, on its page's header: the main
 * one as a button (Dispatch, Receive, Settle shortfall, Accept), the rest
 * in a menu. Nothing shows for someone who can't act on it here.
 */
export function TransferStepActions({
  transfer,
}: {
  transfer: Pick<
    TransferListItem,
    "id" | "status" | "fromLocationId" | "toLocationId" | "requestedBy"
  >;
}) {
  const can = useTransferAbilities(transfer);
  const [modal, setModal] = useState<
    "accept" | "decline" | "cancel" | "recall" | null
  >(null);

  const primary = can.dispatch ? (
    <Button asChild>
      <Link href={href(transfer.id, "dispatch")}>Dispatch</Link>
    </Button>
  ) : can.receive ? (
    <Button asChild>
      <Link href={href(transfer.id, "receive")}>Receive</Link>
    </Button>
  ) : can.accept ? (
    <Button onClick={() => setModal("accept")}>Accept request</Button>
  ) : null;

  const more = [
    can.settle
      ? { label: "Settle shortfall", href: href(transfer.id, "settle") }
      : null,
    can.edit ? { label: "Edit items", href: href(transfer.id, "edit") } : null,
    can.decline ? { label: "Decline request", step: "decline" as const } : null,
    can.recall ? { label: "Recall", step: "recall" as const } : null,
    can.cancel
      ? {
          label:
            transfer.status === "requested"
              ? "Cancel request"
              : "Cancel transfer",
          step: "cancel" as const,
        }
      : null,
  ].filter(Boolean) as (
    | { label: string; href: string }
    | { label: string; step: "decline" | "recall" | "cancel" }
  )[];

  if (!primary && more.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      {primary}
      {more.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="aspect-square px-0"
              aria-label="More actions"
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {more.map((m) =>
              "href" in m ? (
                <DropdownMenuItem key={m.label} asChild>
                  <Link href={m.href}>{m.label}</Link>
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  key={m.label}
                  onSelect={() => setModal(m.step)}
                  className={
                    m.step === "decline" || m.step === "cancel"
                      ? "text-destructive focus:text-destructive"
                      : undefined
                  }
                >
                  {m.label}
                </DropdownMenuItem>
              ),
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <TransferReasonModal
        transferId={transfer.id}
        step={modal}
        onClose={() => setModal(null)}
      />
    </div>
  );
}

/**
 * The one step a list row offers, as a small link to it; the rest are on
 * the transfer's page.
 */
export function TransferNextStep({
  transfer,
}: {
  transfer: Pick<
    TransferListItem,
    "id" | "status" | "fromLocationId" | "toLocationId" | "requestedBy"
  >;
}) {
  const can = useTransferAbilities(transfer);
  const next = can.dispatch
    ? { label: "Dispatch", page: "dispatch" }
    : can.receive
      ? { label: "Receive", page: "receive" }
      : can.accept
        ? { label: "Review request", page: "" }
        : can.settle
          ? { label: "Settle", page: "settle" }
          : null;
  if (!next) return null;
  return (
    <Button
      size="sm"
      variant="clean"
      asChild
      onClick={(e) => e.stopPropagation()}
    >
      <Link
        href={
          next.page
            ? href(transfer.id, next.page)
            : `/inventory/transfers/${transfer.id}`
        }
      >
        {next.label}
      </Link>
    </Button>
  );
}

"use client";

import { FiExternalLink } from "react-icons/fi";
import { Badge } from "@/shared/ui/badge";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { RELATED_LINK } from "@/shared/config/link-styles";
import { getActiveInactiveVariant } from "@/shared/lib/status-variants";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { PaymentLink } from "../hooks/use-payment-links";
import {
  CopyLinkButton,
  PaymentLinkMenu,
  type PaymentLinkHandlers,
} from "./payment-link-columns";

/** A payment link on a phone: what it's for, how often it's been paid, and
 * the link itself to copy or open. */
export function PaymentLinkMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<PaymentLink>) {
  const link = row.original;
  const { fromMinor } = useFormatMoney();
  const handlers = table.options.meta as PaymentLinkHandlers;
  const used =
    link.maxUses != null
      ? `${link.usedCount} of ${link.maxUses} uses`
      : `${link.usedCount} used`;

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(link))}
      title={link.title}
      lines={[
        link.description,
        <span key="use">
          {link.usedCount > 0 ? (
            <button
              type="button"
              className={`[font-size:inherit] ${RELATED_LINK}`}
              onClick={() => handlers.onViewPayments(link)}
            >
              {used}
            </button>
          ) : (
            used
          )}
          {" · "}
          {link.expiresAt
            ? `Expires ${new Date(link.expiresAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`
            : "No expiry"}
        </span>,
        link.reference,
      ]}
      amount={fromMinor(link.amountMinor, link.currency)}
      status={
        <Badge variant={getActiveInactiveVariant(link.status === "active")}>
          {link.status === "active" ? "Active" : "Inactive"}
        </Badge>
      }
      actions={<PaymentLinkMenu link={link} {...handlers} />}
      footer={
        link.payUrl ? (
          <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
            <span className="min-w-0 flex-1 truncate">{link.payUrl}</span>
            <CopyLinkButton url={link.payUrl} />
            <a
              href={link.payUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground"
              aria-label="Open the payment link"
            >
              <FiExternalLink className="size-4" />
            </a>
          </div>
        ) : (
          <p className="text-[13px] text-muted-foreground">
            No domain configured
          </p>
        )
      }
    />
  );
}

"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import Image from "next/image";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { MediaRow } from "../types/media.type";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { RowActions } from "@/shared/ui/row-actions";
import { Button } from "@/shared/ui/button";
import { FiCopy, FiFileText, FiExternalLink } from "react-icons/fi";

function formatBytes(bytes?: number | null) {
  if (!bytes || bytes <= 0) return "—";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(k)),
    sizes.length - 1,
  );
  const value = bytes / Math.pow(k, i);
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${sizes[i]}`;
}

function fmtDate(raw: any) {
  const d = raw ? new Date(raw) : null;
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function MediaMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<MediaRow>) {
  const m = row.original;

  const isImage = (m.mimeType ?? "").startsWith("image/");
  const shortType = (m.mimeType ?? "—").split("/")[1] || (m.mimeType ?? "—");

  const handleCopy = async () => {
    if (!m.url) return;
    try {
      await navigator.clipboard.writeText(m.url);
    } catch {
      // optional toast
    }
  };

  const openUrl = () => {
    if (!m.url) return;
    window.open(m.url, "_blank", "noreferrer");
  };

  const iconButton = "size-8 text-muted-foreground hover:text-foreground";

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(m))}
      className="select-none"
      media={
        <div className="relative flex size-12 items-center justify-center overflow-hidden rounded-md border bg-muted">
          {isImage && m.url ? (
            <Image
              src={m.url}
              alt={m.fileName ?? "Media"}
              fill
              sizes="48px"
              className="object-cover"
            />
          ) : (
            <FiFileText className="text-muted-foreground" size={18} />
          )}
        </div>
      }
      title={m.fileName ?? "—"}
      lines={[
        facts(shortType.toUpperCase(), m.size && formatBytes(m.size)),
        fmtDate(m.createdAt),
      ]}
      actions={
        <>
          {m.url ? (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={openUrl}
                title="Open"
                aria-label="Open"
                className={iconButton}
              >
                <FiExternalLink size={14} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleCopy}
                title="Copy URL"
                aria-label="Copy URL"
                className={iconButton}
              >
                <FiCopy size={14} />
              </Button>
            </>
          ) : null}
          <RowActions
            row={m as any}
            editHref={undefined}
            deleteEndpoint={`/api/media/${m.id}`}
            refetchKey="media-files"
          />
        </>
      }
    />
  );
}

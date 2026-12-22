// features/blog/components/blog-posts-mobile-row.tsx
"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import Image from "next/image";
import Link from "next/link";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { RowActions } from "@/shared/ui/row-actions";
import { MdArticle } from "react-icons/md";

import type { BlogPostListRow, BlogPostStatus } from "../types/blog-post.type";
import {
  getBlogPostStatusLabel,
  getBlogPostStatusVariant,
} from "@/shared/lib/status-variants";

function fmtDate(raw: any) {
  const d = raw ? new Date(raw) : null;
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function BlogPostsMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<BlogPostListRow>) {
  const p = row.original;
  const meta = (table.options.meta ?? {}) as {
    canUpdate?: boolean;
    canDelete?: boolean;
  };

  const status = (p.status ?? "draft") as BlogPostStatus;
  const editHref = `/content/blog/edit/${p.id}`;

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(p))}
      media={
        <div className="relative flex size-12 items-center justify-center overflow-hidden rounded-md border bg-muted">
          {p.coverImageUrl ? (
            <Image
              src={p.coverImageUrl}
              alt={p.title ?? "Post"}
              fill
              sizes="48px"
              className="object-cover"
            />
          ) : (
            <MdArticle className="text-muted-foreground" size={18} />
          )}
        </div>
      }
      title={
        <Link
          href={editHref}
          className="hover:underline"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {p.title ?? "—"}
        </Link>
      }
      lines={[
        <span key="status" className="flex items-center gap-2">
          <Badge variant={getBlogPostStatusVariant(status)}>
            {getBlogPostStatusLabel(status)}
          </Badge>
          <span className="truncate">
            {p.publishedAt
              ? `Published ${fmtDate(p.publishedAt)}`
              : `Created ${fmtDate(p.createdAt)}`}
          </span>
        </span>,
      ]}
      actions={
        <RowActions
          row={p as any}
          editHref={editHref}
          deleteEndpoint={`/api/blog-posts/${p.id}`}
          refetchKey="blog-posts"
          canEdit={meta.canUpdate}
          canDelete={meta.canDelete}
        />
      }
    />
  );
}

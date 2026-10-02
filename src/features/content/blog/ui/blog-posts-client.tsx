// features/blog/components/blog-post-client.tsx
"use client";

import { Newspaper } from "lucide-react";
import { useMemo, useState } from "react";
import { DataTable } from "@/shared/ui/data-table";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { useSession } from "next-auth/react";
import { useGetBlogPosts } from "../hooks/use-blog-post";
import { blogPostColumns } from "./blog-posts-column";
import type { BlogPostListRow } from "../types/blog-post.type";
import { Button } from "@/shared/ui/button";
import Link from "next/link";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useBlogPostCountsForTabs } from "../hooks/use-blog-post-count";
import { BlogPostsMobileRow } from "./blog-posts-mobile-row";
import { ExportMenu } from "@/shared/ui/export-menu";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { EmptyState } from "@/shared/ui/empty-state";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useBlogPermissions } from "../hooks/use-blog-permissions";

type StatusTab = "all" | "published" | "draft";

export function BlogPostClient({ data = [] }: { data?: BlogPostListRow[] }) {
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();
  const axios = useAxiosAuth();
  const { permissions } = useAuthPermissions();
  const { canCreate, canUpdate, canDelete } = useBlogPermissions(permissions);

  const [statusTab, setStatusTab] = useState<StatusTab>("published");

  const query = useMemo(
    () => ({
      limit: 500,
      offset: 0,
      status: statusTab === "all" ? undefined : statusTab,
      storeId: activeStoreId || undefined,
    }),
    [statusTab, activeStoreId],
  );

  const { data: list, isLoading: isListLoading } = useGetBlogPosts(
    query,
    session,
  );

  const tabCounts = useBlogPostCountsForTabs(session, axios, {
    storeId: activeStoreId || undefined,
  });

  if (authStatus === "loading" || isListLoading || tabCounts.isLoading)
    return <Loading />;

  const rows = data.length ? data : (list?.rows ?? []);

  const chips: FilterChip<StatusTab>[] = [
    { value: "published", label: "Published", count: tabCounts.published },
    { value: "draft", label: "Draft", count: tabCounts.draft },
    { value: "all", label: "All", count: tabCounts.all },
  ];

  // ✅ toolbarRight: side-by-side on mobile, stacked on desktop
  const toolbarRight = !data.length ? (
    <div className="flex gap-2">
      {canCreate && (
        <Link href="/content/blog/new" className="flex-1">
          <Button className="w-full">Add Post</Button>
        </Link>
      )}

      <ExportMenu
        exportPath="/api/blog-posts/export-posts"
        query={{
          storeId: activeStoreId || undefined,
          status: statusTab === "all" ? undefined : statusTab,
        }}
      />
    </div>
  ) : null;

  if (!data.length && tabCounts.all === 0) {
    return (
      <section className="space-y-4">
        <PageHeader
          title="Blog posts"
          description="Write posts and link products to drive SEO and sales."
          tooltip="Posts can link products; categories can be derived from linked products."
        >
          {toolbarRight}
        </PageHeader>

        <EmptyState
          icon={<Newspaper />}
          title="No blog posts yet"
          description="Write your first post to share updates, guides, or product stories — and drive SEO traffic to your store."
          primaryAction={
            canCreate
              ? { label: "Add Post", href: "/content/blog/new" }
              : undefined
          }
        />
      </section>
    );
  }

  return (
    <section className="space-y-4">
      {!data.length && (
        <PageHeader
          title="Blog posts"
          description="Write posts and link products to drive SEO and sales."
          tooltip="Posts can link products; categories can be derived from linked products."
        >
          {toolbarRight}
        </PageHeader>
      )}
      <div className="mt-12">
        <DataTable
          columns={blogPostColumns(canUpdate, canDelete)}
          data={rows}
          filterKey="title"
          filterPlaceholder="Search by post title..."
          defaultPageSize={20}
          pageSizeOptions={[10, 20, 50, 100]}
          allowCustomPageSize
          mobileRow={BlogPostsMobileRow}
          tableMeta={{ canUpdate, canDelete }}
          emptyState={{
            title: "No posts in this view",
            description: "Try a different status tab or search term.",
          }}
          toolbarLeft={
            !data.length ? (
              <FilterChips<StatusTab>
                value={statusTab}
                onChange={setStatusTab}
                chips={chips}
                wrap
              />
            ) : null
          }
        />
      </div>
    </section>
  );
}

"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import Image from "next/image";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

type ContentTipCategory = "how_to" | "feature_update" | "testimonial";

type ContentTip = {
  id: string;
  category: ContentTipCategory;
  title: string;
  body: string;
  imageUrl?: string;
  ctaUrl?: string;
};

type PlatformPost = {
  id: string;
  title: string;
  excerpt: string | null;
  body: string;
  coverImageUrl: string | null;
  category: ContentTipCategory;
  slug: string;
};

const BLOG_BASE_URL = "https://salescenta.com/blog";

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

// The category as a plain label above the title. It used to sit beside
// an icon in a tinted circle, a different tint per category, which put a
// coloured dot on every card for no information the word doesn't give.
const CATEGORY_LABEL: Record<ContentTipCategory, string> = {
  how_to: "How-to",
  feature_update: "What's new",
  testimonial: "Success story",
};

// Web equivalent of the mobile app's Tips & Updates carousel — same public
// /api/content/platform-posts endpoint, same blog posts, just rendered as
// a horizontally-scrolling row of link-out cards instead of RN components.
export function TipsCarousel() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const { data: tips = [] } = useQuery({
    queryKey: ["content", "platform-posts"],
    staleTime: 60 * 60 * 1000,
    enabled: hasToken,
    queryFn: async (): Promise<ContentTip[]> => {
      const res = await axios.get("/api/content/platform-posts", {
        params: { limit: 3 },
      });
      const posts = (res.data.data ?? res.data)?.items as PlatformPost[];

      return posts.map((post) => ({
        id: post.id,
        category: post.category,
        title: post.title,
        body: post.excerpt || stripHtml(post.body),
        imageUrl: post.coverImageUrl ?? undefined,
        ctaUrl: `${BLOG_BASE_URL}/${post.slug}`,
      }));
    },
  });

  if (!tips.length) return null;

  return (
    <div className="mt-20 space-y-3">
      <h3 className="text-[15px] font-semibold text-foreground">
        Tips and updates
      </h3>
      {/* Always one row of three: cards share the width, and the row scrolls once they'd go under 240px. */}
      <div className="grid auto-cols-[minmax(240px,1fr)] grid-flow-col gap-6 overflow-x-auto snap-x snap-mandatory pb-2">
        {tips.map((tip) => {
          return (
            <a
              key={tip.id}
              href={tip.ctaUrl}
              target="_blank"
              rel="noreferrer"
              className="block snap-start overflow-hidden rounded-xl border bg-card transition-colors hover:border-foreground/20"
            >
              {tip.imageUrl && (
                <div className="relative h-44 w-full bg-muted">
                  <Image
                    src={tip.imageUrl}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="(min-width: 1024px) 33vw, 240px"
                  />
                </div>
              )}
              <div className="space-y-2 p-3.5">
                <div className="text-xs text-muted-foreground">
                  {CATEGORY_LABEL[tip.category]}
                </div>
                <div className="line-clamp-2 text-sm font-semibold text-foreground">
                  {tip.title}
                </div>
                <p className="line-clamp-3 text-xs text-muted-foreground">
                  {tip.body}
                </p>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}

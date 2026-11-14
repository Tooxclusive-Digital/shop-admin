"use client";

import { useEffect } from "react";

/** The count in front of the title: "(3) Orders | SalesCenta". */
const COUNT_PREFIX = /^\(\d+\+?\)\s/;
const BADGE_ID = "unread-favicon";
const ICON_SRC = "/favicon.ico";
const SIZE = 32;

const withCount = (title: string, count: number) => {
  const base = title.replace(COUNT_PREFIX, "");
  if (count <= 0) return base;
  return `(${count > 99 ? "99+" : count}) ${base}`;
};

/** The tab icon with a dot in its corner, as a data URL. */
let badgedIcon: Promise<string | null> | null = null;
function drawBadgedIcon(): Promise<string | null> {
  badgedIcon ??= new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = SIZE;
        canvas.height = SIZE;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, SIZE, SIZE);
        // A white ring keeps the dot visible on the icon and on a dark
        // tab strip alike.
        ctx.beginPath();
        ctx.arc(SIZE - 8, 8, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(SIZE - 8, 8, 6, 0, Math.PI * 2);
        ctx.fillStyle = "#e5484d";
        ctx.fill();
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = ICON_SRC;
  });
  return badgedIcon;
}

/**
 * Shows unread notifications on the browser tab, the way Gmail does, so
 * someone with the admin open in a background tab sees a new order
 * without switching to it: the count in front of the page title, and a
 * dot on the tab icon. Both go away when everything is read.
 *
 * Next.js rewrites the title on every navigation, so it's put back each
 * time the title changes.
 */
export function useTabUnreadBadge(count: number) {
  // The title.
  useEffect(() => {
    const apply = () => {
      const next = withCount(document.title, count);
      if (document.title !== next) document.title = next;
    };
    apply();

    const observer = new MutationObserver(apply);
    observer.observe(document.head, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    return () => {
      observer.disconnect();
      document.title = withCount(document.title, 0);
    };
  }, [count]);

  // The icon: a link of its own, added last so the browser uses it over
  // the page's usual icon, and taken away when there's nothing unread.
  const hasUnread = count > 0;
  useEffect(() => {
    if (!hasUnread) return;
    let cancelled = false;

    // Kept last: icons the page adds later (on navigation) would win.
    const keepLast = () => {
      const link = document.getElementById(BADGE_ID);
      const icons = document.head.querySelectorAll('link[rel~="icon"]');
      if (link && icons[icons.length - 1] !== link) {
        document.head.appendChild(link);
      }
    };
    const observer = new MutationObserver(keepLast);

    drawBadgedIcon().then((href) => {
      if (cancelled || !href) return;
      let link = document.getElementById(BADGE_ID) as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement("link");
        link.id = BADGE_ID;
        link.rel = "icon";
        link.type = "image/png";
      }
      link.href = href;
      document.head.appendChild(link);
      observer.observe(document.head, { childList: true });
    });

    return () => {
      cancelled = true;
      observer.disconnect();
      document.getElementById(BADGE_ID)?.remove();
    };
  }, [hasUnread]);
}

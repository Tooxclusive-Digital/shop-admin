"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";

/**
 * Leaves the dashboard once its sign-in is gone, instead of leaving pages
 * that wait for a session showing the loading bar forever.
 *
 * Once next-auth's copy of the session in this tab is empty, it never asks
 * the server again (only another tab can wake it), and pages that need a
 * session wait for good. The copy empties when the cookie goes (signed out
 * in another tab, or the session ran out) but also when one session check
 * fails, e.g. while a laptop wakes before its Wi-Fi is back. So this asks
 * the server: no session → sign in again; still signed in → reload to pick
 * it back up; no answer → ask again shortly, and as soon as it's online.
 */
export function SessionWatch() {
  const { status } = useSession();

  useEffect(() => {
    if (status !== "unauthenticated") return;

    let stopped = false;
    let checking = false;
    let delay = 2000;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = async () => {
      if (stopped || checking) return;
      checking = true;
      clearTimeout(timer);
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (res.ok) {
          const current = await res.json();
          if (stopped) return;
          if (current?.user) window.location.reload();
          else window.location.replace("/?reason=session_expired");
          stopped = true;
          return;
        }
      } catch {
        // Offline: ask again below.
      } finally {
        checking = false;
      }
      if (stopped) return;
      timer = setTimeout(check, delay);
      delay = Math.min(delay * 2, 30_000);
    };

    check();
    window.addEventListener("online", check);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("online", check);
    };
  }, [status]);

  return null;
}

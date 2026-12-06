import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { FontChoice } from "./content";

// The same rules the backend uses to send (campaign-fonts.ts there), so
// the canvas shows what goes out.

export const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
export const SERIF = "Georgia, 'Times New Roman', Times, serif";

// Installed on most computers and phones: named, never fetched.
const SYSTEM = new Set([
  "arial",
  "helvetica",
  "helvetica neue",
  "georgia",
  "times",
  "times new roman",
  "verdana",
  "tahoma",
  "trebuchet ms",
  "courier",
  "courier new",
  "segoe ui",
]);

// Names for "whatever the device has", which say nothing about the store.
const GENERIC = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
]);

const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9 \-]{0,60}$/;

type StoreFont = { name: string; stack: string; google: string | null };

/** A theme's font stack as one an email can use, or null for none. */
function storeFont(stack?: string | null): StoreFont | null {
  const families = (stack ?? "")
    .split(",")
    .map((f) => f.trim().replace(/^['"]|['"]$/g, ""))
    .filter(Boolean);
  const first = families[0];
  if (!first || !SAFE_NAME.test(first)) return null;
  const key = first.toLowerCase();
  if (GENERIC.has(key)) return null;
  const lower = families.map((f) => f.toLowerCase());
  const serif = lower.includes("serif") || lower.includes("ui-serif");
  return {
    name: first,
    stack: `'${first}', ${serif ? SERIF : SANS}`,
    google: SYSTEM.has(key) ? null : first,
  };
}

export type EmailFonts = {
  body: string;
  heading: string;
  /**
   * The store's Google Fonts, by family name. Loaded whatever the choice,
   * so the Store font option can be shown in them.
   */
  load: string[];
  /** The store's own fonts, when the theme names them. */
  store: {
    body: string | null;
    heading: string | null;
    /** Its body font as a stack, for showing the option. */
    stack: string | null;
  };
  /** Still reading the store's theme. */
  loading: boolean;
};

export function googleFontHref(family: string): string {
  const name = encodeURIComponent(family).replace(/%20/g, "+");
  return `https://fonts.googleapis.com/css2?family=${name}:ital,wght@0,400;0,600;0,700;1,400&display=swap`;
}

/**
 * The fonts the email uses: Modern, Classic, or the live storefront's
 * heading and body fonts.
 */
export function useEmailFonts(
  choice: FontChoice | undefined,
  storeId: string | null | undefined,
): EmailFonts {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const theme = useQuery({
    queryKey: ["storefront-config", "published-fonts", storeId],
    enabled: !!session?.backendTokens?.accessToken && !!storeId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const res = await axios.get(
        `/api/storefront-config/admin/stores/${storeId}/config`,
      );
      const config = res.data?.data ?? res.data;
      const fonts = config?.theme?.fonts ?? {};
      return {
        sans: (fonts.sans as string | undefined) ?? null,
        heading: (fonts.heading as string | undefined) ?? null,
      };
    },
  });

  const body = storeFont(theme.data?.sans);
  const heading = storeFont(theme.data?.heading) ?? body;
  const store = {
    body: body?.name ?? null,
    heading: heading?.name ?? null,
    stack: body?.stack ?? null,
  };
  const load = [
    ...new Set([body?.google, heading?.google].filter((f): f is string => !!f)),
  ];

  if (choice === "serif") {
    return { body: SERIF, heading: SERIF, load, store, loading: false };
  }
  if (choice !== "store") {
    return { body: SANS, heading: SANS, load, store, loading: false };
  }
  return {
    body: body?.stack ?? SANS,
    heading: heading?.stack ?? SANS,
    load,
    store,
    loading: theme.isLoading,
  };
}

import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "@/shared/ui/sonner";
import { NextAuthProvider } from "@/lib/providers/next-auth-providers";
import ReactQueryProvider from "@/lib/providers/react-query-provider";
import { ThemeProvider } from "@/lib/providers/theme-provider";
import { StoreScopeProvider } from "@/lib/providers/store-scope-provider";
import { Suspense } from "react";
import Loading from "@/shared/ui/loading";

// Figtree, as CentaHR's dashboard uses (2026-11-16; was Plus Jakarta
// Sans). Self-hosted (the variable latin file, from @fontsource-variable/
// figtree, OFL) rather than next/font/google, which fetched it from Google
// at build time: Turbopack couldn't always parse what Google sent back
// ("next/font/google queries have exactly one entry"), failing CI and
// Railway builds at random. It has tabular figures, so amounts still line
// up; like the old font it has no naira sign, which comes from the system.
const figtree = localFont({
  src: "./fonts/figtree-latin-variable.woff2",
  weight: "300 900",
  variable: "--font-figtree",
  display: "swap",
});

// Bricolage Grotesque for headings (`font-display`), as on CentaHR and
// salescenta.com. Figures stay in Figtree, whose digits line up.
const bricolage = localFont({
  src: "./fonts/bricolage-latin-variable.woff2",
  weight: "200 800",
  variable: "--font-bricolage",
  display: "swap",
});

// Only the naira sign, which the file above lacks.
const naira = localFont({
  src: "./fonts/bricolage-naira.woff2",
  weight: "200 800",
  variable: "--font-naira",
  display: "swap",
  adjustFontFallback: false,
  preload: false,
  declarations: [{ prop: "unicode-range", value: "U+20A6" }],
});

export const metadata: Metadata = {
  title: {
    default: "SalesCenta — Business Management Tool",
    template: "%s | SalesCenta",
  },
  description:
    "SalesCenta is the all-in-one business tool for running your store — inventory, orders, bookings, invoicing, payments, and sales analytics, all in real time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${figtree.variable} ${bricolage.variable} ${naira.variable} antialiased`}
      >
        <Suspense fallback={<Loading />}>
          <NextAuthProvider>
            <ReactQueryProvider>
              <StoreScopeProvider>
                <ThemeProvider>
                  {children}
                  <Toaster position="bottom-right" />
                </ThemeProvider>
              </StoreScopeProvider>
            </ReactQueryProvider>
          </NextAuthProvider>
        </Suspense>
      </body>
    </html>
  );
}

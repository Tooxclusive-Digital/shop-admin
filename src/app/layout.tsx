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
import { IS_DEMO } from "@/features/demo/is-demo";
import { PHONE_TO_APP_SCRIPT } from "@/features/demo/phone";

// Self-hosted (the variable latin file from Google Fonts, in ./fonts)
// rather than next/font/google, which fetched it from Google at build
// time: Turbopack couldn't always parse what Google sent back ("next/font/
// google queries have exactly one entry"), failing CI and Railway builds
// at random.
const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans-latin-variable.woff2",
  weight: "200 800",
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SalesCenta — Business Management Tool",
    template: "%s | SalesCenta",
  },
  description:
    "SalesCenta is the all-in-one business tool for running your store — inventory, orders, bookings, invoicing, payments, and sales analytics, all in real time.",
  // The demo is a made-up store: never in search results.
  ...(IS_DEMO ? { robots: { index: false, follow: false } } : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      {IS_DEMO && (
        <head>
          {/* Phones get the app at /app, before this page draws. */}
          <script dangerouslySetInnerHTML={{ __html: PHONE_TO_APP_SCRIPT }} />
        </head>
      )}
      <body className={`${jakarta.variable} antialiased`}>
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

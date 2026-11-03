import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // The Dockerfile builds with NEXT_OUTPUT=standalone: a self-contained
  // server.js with only the dependencies it uses, for a small image.
  // Everywhere else (Railway, CI, local) keeps the default build that
  // `next start` serves.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // Pin the workspace root — a stray lockfile in the home directory
  // otherwise makes Turbopack infer the wrong root.
  turbopack: {
    root: path.join(__dirname),
  },
  // Next resizes images again (unoptimized was on): a 128px POS tile or a
  // table thumbnail downloaded the original photo, a median of 610 KB and
  // up to 3.7 MB for LSA home. Only these hosts are resized; an image from
  // any other host comes back broken in production, so a new one goes
  // here first. Same list as the storefront (shop-storefront #111).
  // data:, blob: (upload previews) and .svg images are never resized.
  images: {
    remotePatterns: [
      // Our storage: both S3 hostname forms, and the CDN in front.
      { protocol: "https", hostname: "centa-hr.s3.eu-west-3.amazonaws.com" },
      { protocol: "https", hostname: "centa-hr.s3.amazonaws.com" },
      { protocol: "https", hostname: "d12c1lxe8klbdd.cloudfront.net" },
      // Theme demo photos, shown in the storefront editor.
      { protocol: "https", hostname: "images.unsplash.com" },
      // Imported from merchants' old sites, and merchants' own domains.
      { protocol: "https", hostname: "cdn.shopify.com" },
      { protocol: "https", hostname: "lsahome.co" },
      { protocol: "https", hostname: "greysteed.com" },
      { protocol: "https", hostname: "www.brooklinen.com" },
      { protocol: "https", hostname: "lsahome.instawp.site" },
      // Placeholders.
      { protocol: "https", hostname: "placehold.co" },
    ],
  },
};

export default nextConfig;

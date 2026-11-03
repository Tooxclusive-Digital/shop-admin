import path from "path";
import type { NextConfig } from "next";
import { IMAGE_HOSTS } from "./src/shared/config/image-hosts";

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
  // up to 3.7 MB for LSA home. Only the hosts in IMAGE_HOSTS are resized;
  // AppImage shows an image from any other host as it is. data:, blob:
  // (upload previews) and .svg images are never resized.
  images: {
    remotePatterns: IMAGE_HOSTS.map((hostname) => ({
      protocol: "https" as const,
      hostname,
    })),
  },
};

export default nextConfig;

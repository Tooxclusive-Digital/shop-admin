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
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "centa-hr.s3.amazonaws.com",
        port: "",
      },
      { protocol: "https", hostname: "placehold.co" },
    ],
  },
};

export default nextConfig;

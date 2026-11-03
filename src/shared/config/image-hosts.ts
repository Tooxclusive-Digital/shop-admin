/**
 * The hosts whose images Next resizes. next.config's images.remotePatterns
 * is built from this list; the resizer answers an image from any other
 * host with an error, so AppImage shows those as they are instead.
 *
 * Same hosts as the storefront (shop-storefront #111). Kept free of path
 * aliases: next.config.ts imports it before they exist.
 */
export const IMAGE_HOSTS = [
  // Our storage: both S3 hostname forms, and the CDN in front, under our
  // own name and its CloudFront one.
  "centa-hr.s3.eu-west-3.amazonaws.com",
  "centa-hr.s3.amazonaws.com",
  "cdn.salescenta.com",
  "d12c1lxe8klbdd.cloudfront.net",
  // Theme demo photos, shown in the storefront editor.
  "images.unsplash.com",
  // Imported from merchants' old sites, and merchants' own domains.
  "cdn.shopify.com",
  "lsahome.co",
  "greysteed.com",
  "www.brooklinen.com",
  "lsahome.instawp.site",
  // Placeholders.
  "placehold.co",
] as const;

const HOSTS: ReadonlySet<string> = new Set(IMAGE_HOSTS);

/**
 * Whether Next can resize this image: one of our own files (/images/…),
 * or https from a listed host. Never data:, blob: (upload previews) or
 * SVG, which Next serves untouched anyway.
 */
export function canResizeImage(src: string): boolean {
  const path = src.split("?", 1)[0].toLowerCase();
  if (path.endsWith(".svg")) return false;
  if (src.startsWith("/")) return !src.startsWith("//");
  try {
    const url = new URL(src);
    return url.protocol === "https:" && HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

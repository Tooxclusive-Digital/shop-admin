/**
 * Where the admin's own server reaches the backend: route handlers and
 * the proxy, never the browser.
 *
 * API_URL is the private address when the admin and the backend share a
 * private network (Railway today, http://shop-backend.railway.internal:8080;
 * a VPC on AWS later), so these calls never leave it. Without it, the
 * public address the browser uses. The browser always uses
 * NEXT_PUBLIC_BACKEND_URL: a private address means nothing to it.
 */
export function serverBackendUrl(): string {
  return (
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    ""
  ).replace(/\/+$/, "");
}

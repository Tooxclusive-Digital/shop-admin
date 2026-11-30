/**
 * A page that sent someone to sign in and wants them back afterwards,
 * with its address as it was: the /connect/centahr approval page, opened
 * by CentaHR with its client, return address and state in the query.
 *
 * Kept in sessionStorage, so it stays with this tab and is gone once
 * used. Only pages on the list below can be returned to, so the value
 * can never send anyone off the admin.
 */
const KEY = "salescenta:after-sign-in";
const RETURNABLE = ["/connect/"];

export function rememberReturnPath(path: string) {
  try {
    sessionStorage.setItem(KEY, path);
  } catch {
    // Storage unavailable: they land on the dashboard as usual.
  }
}

/** Where to go after signing in instead of the dashboard, used once. */
export function takeReturnPath(): string | null {
  try {
    const path = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (
      path &&
      path.startsWith("/") &&
      !path.startsWith("//") &&
      RETURNABLE.some((p) => path.startsWith(p))
    ) {
      return path;
    }
  } catch {
    // As above.
  }
  return null;
}

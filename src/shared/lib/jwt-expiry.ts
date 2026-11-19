/**
 * When a JWT stops being accepted, from its `exp` claim, in epoch ms.
 * Null when there's no token or it can't be read.
 *
 * Read, not verified: this only decides whether a token is still worth
 * sending. The backend verifies every token it's sent.
 *
 * The login and refresh replies carry an `expiresIn` too, but it isn't the
 * token's lifetime (it's an epoch-ms time ten minutes out), so the token
 * itself is the only reliable source.
 */
export function jwtExpiresAt(token: string | null | undefined): number | null {
  const payload = token?.split(".")[1];
  if (!payload) return null;

  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const exp = JSON.parse(json)?.exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

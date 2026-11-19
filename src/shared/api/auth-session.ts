"use client";

import type { InternalAxiosRequestConfig } from "axios";
import type { Session } from "next-auth";
import { signOut } from "next-auth/react";
import { axiosInstance, isAxiosError } from "./axios";

/**
 * Keeps the shared axios instance signed in.
 *
 * The access token lasts 4 hours and the refresh token 7 days. When a call
 * is refused with 401, the tab trades the refresh token for a new access
 * token once, retries the call with it, and sends every later call with it.
 * The session ends only when the refresh itself is refused.
 *
 * This replaced one pair of interceptors per useAxiosAuth caller (a page
 * mounts dozens). Each refused call started its own refresh, so a page that
 * came back after the token expired fired one per query and could hit the
 * backend's limit of 30 per 10 minutes, and the retry was sent with the old
 * token from the hook's closure, so it was refused again. The query then
 * stayed failed (4xx isn't retried) and the page never recovered.
 */

type SessionUpdate = (data?: unknown) => Promise<Session | null | undefined>;

/** The backend's wording when an impersonation grant is no longer live
 *  (PrimaryGuard.assertGrantStillLive). Matched exactly so an ordinary
 *  403 — a missing permission — is left alone. */
const SUPPORT_SESSION_ENDED = "This support session is no longer active.";

// The latest session any useAxiosAuth caller rendered with, and
// next-auth's update() for saving a new token into the sign-in cookie.
let session: Session | null = null;
let updateSession: SessionUpdate | null = null;

// Access tokens a refresh has replaced, and the newest one. The session
// catches up a render after a refresh, or never if the cookie couldn't be
// saved, so calls go out with `newest` meanwhile.
const replaced = new Set<string>();
let newest: string | null = null;

let renewing: Promise<string> | null = null;
let ending = false;

/** Called on every useAxiosAuth render, in the browser only. */
export function rememberSession(next: Session | null, update: SessionUpdate) {
  session = next;
  updateSession = update;
}

/** The access token to send now: the newest this tab holds. */
export function currentAccessToken(): string | undefined {
  const token = session?.backendTokens?.accessToken;
  if (token && newest && replaced.has(token)) return newest;
  return token;
}

/** A token this session issued: the current one, or one a refresh replaced. */
function isSessionToken(token: string | undefined): token is string {
  if (!token) return false;
  return (
    token === session?.backendTokens?.accessToken ||
    token === newest ||
    replaced.has(token)
  );
}

class SessionEndedError extends Error {
  constructor() {
    super("The session has ended");
  }
}

async function endSession() {
  if (ending) return;
  ending = true;
  await signOut({ callbackUrl: "/?reason=session_expired" });
}

async function refresh(stale: string): Promise<string> {
  // No session in this tab right now (e.g. a session check failed while
  // the laptop was waking): not a reason to sign out. SessionWatch asks
  // the server and reloads or signs in again.
  if (!session) throw new Error("No session to refresh");

  const refreshToken = session.backendTokens?.refreshToken;
  // A support session carries no refresh token: it ends with its token.
  if (!refreshToken) {
    await endSession();
    throw new SessionEndedError();
  }

  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/auth/refresh`,
    {
      method: "POST",
      headers: { authorization: `Refresh ${refreshToken}` },
    },
  );

  // Refused: the refresh token has run out, or the person was removed.
  // Nothing brings that back, so sign in again.
  if (res.status === 401 || res.status === 403) {
    await endSession();
    throw new SessionEndedError();
  }
  // Throttled or down: keep the session, and let the next call try again.
  if (!res.ok) throw new Error(`Session refresh failed (${res.status})`);

  const body = (await res.json()) as {
    accessToken?: string;
    expiresIn?: number;
  };
  if (!body.accessToken) throw new Error("Session refresh sent no token");

  replaced.add(stale);
  newest = body.accessToken;

  // Into the sign-in cookie, so a reload or another tab starts with it. If
  // that doesn't land (the cookie's gone), this tab still has the token.
  try {
    await updateSession?.({
      backendTokens: {
        accessToken: body.accessToken,
        expiresIn: body.expiresIn,
      },
    });
  } catch {
    // Kept in memory above.
  }

  return body.accessToken;
}

/**
 * A working token in place of `sent`, which the backend refused: the one a
 * refresh already got, or a new one. One refresh at a time, however many
 * calls were refused together.
 */
export function renewAccessToken(sent: string): Promise<string> {
  const current = currentAccessToken();
  if (current && current !== sent) return Promise.resolve(current);

  renewing ??= refresh(sent).finally(() => {
    renewing = null;
  });
  return renewing;
}

/**
 * fetch() for the calls that can't use axios (streamed replies): sends the
 * newest token and, if it's refused, renews it and sends once more. The
 * body must be resendable, e.g. a string.
 */
export async function fetchWithSession(
  input: string,
  init: RequestInit = {},
): Promise<Response> {
  const send = (token: string | undefined) => {
    const headers = new Headers(init.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return fetch(input, { ...init, headers });
  };

  const token = currentAccessToken();
  const res = await send(token);
  if (res.status !== 401 || !isSessionToken(token)) return res;

  try {
    return await send(await renewAccessToken(token));
  } catch {
    return res;
  }
}

type RetriedConfig = InternalAxiosRequestConfig & { _renewed?: boolean };

function bearerOf(config: InternalAxiosRequestConfig): string | undefined {
  const value = config.headers.get("Authorization");
  return typeof value === "string" && value.startsWith("Bearer ")
    ? value.slice("Bearer ".length)
    : undefined;
}

let installed = false;

/** Adds the interceptors to the shared instance, once per page load. */
export function installAuthInterceptors() {
  if (installed) return;
  installed = true;

  // A dev hot reload runs this module again: drop the previous copy's
  // interceptors, which would read that copy's (no longer updated) session.
  const store = globalThis as unknown as {
    __salescentaAuthInterceptors?: [number, number];
  };
  if (store.__salescentaAuthInterceptors) {
    const [request, response] = store.__salescentaAuthInterceptors;
    axiosInstance.interceptors.request.eject(request);
    axiosInstance.interceptors.response.eject(response);
  }

  const request = axiosInstance.interceptors.request.use((config) => {
    // A caller that set its own Authorization keeps it.
    if (!config.headers.get("Authorization")) {
      const token = currentAccessToken();
      if (token) config.headers.set("Authorization", `Bearer ${token}`);
    }
    return config;
  });

  const response = axiosInstance.interceptors.response.use(
    (res) => res,
    async (error: unknown) => {
      if (!isAxiosError(error)) return Promise.reject(error);
      const status = error.response?.status;

      // A support session that was revoked or expired answers 403 with
      // this exact message. It cannot recover — no refresh will revive a
      // grant the merchant ended — so end the session here too, rather
      // than leave the operator in a dashboard where every call fails.
      const message = (error.response?.data as { error?: { message?: string } })
        ?.error?.message;
      if (status === 403 && message === SUPPORT_SESSION_ENDED) {
        await signOut({ callbackUrl: "/?reason=support_session_ended" });
        return Promise.reject(error);
      }

      const config = error.config as RetriedConfig | undefined;
      if (status !== 401 || !config || config._renewed) {
        return Promise.reject(error);
      }

      // Only calls sent with this session's token: a 401 on anything else
      // (no token yet, or one a caller supplied) isn't the session expiring.
      const sent = bearerOf(config);
      if (!isSessionToken(sent)) return Promise.reject(error);

      let fresh: string;
      try {
        fresh = await renewAccessToken(sent);
      } catch {
        return Promise.reject(error);
      }

      config._renewed = true;
      config.headers.set("Authorization", `Bearer ${fresh}`);
      return axiosInstance(config);
    },
  );

  store.__salescentaAuthInterceptors = [request, response];
}

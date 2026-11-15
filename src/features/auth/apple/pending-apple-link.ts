"use client";

import { toast } from "sonner";
import { axiosInstance, isAxiosError } from "@/shared/api/axios";

/**
 * "Already use SalesCenta?" from an Apple signup: the person signs in the
 * usual way, and the Apple ID in their signup ticket is connected to that
 * account once they're in. Kept in sessionStorage, not the URL, so it
 * survives the trip through /2fa.
 */
const KEY = "salescenta:pending-apple-ticket";

export function rememberAppleTicket(ticket: string) {
  try {
    sessionStorage.setItem(KEY, ticket);
  } catch {
    // Private mode or blocked storage: connecting just won't happen.
  }
}

export function hasPendingAppleTicket(): boolean {
  try {
    return !!sessionStorage.getItem(KEY);
  } catch {
    return false;
  }
}

/**
 * Connects a remembered Apple ID to the account just signed in to. Never
 * throws: a failed connect mustn't spoil a successful sign-in.
 */
export async function connectPendingApple(accessToken: string) {
  let ticket: string | null = null;
  try {
    ticket = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
  } catch {
    return;
  }
  if (!ticket) return;

  try {
    await axiosInstance.post(
      "/api/auth/apple/link",
      { ticket },
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    toast.success("Apple is connected. Next time, just sign in with Apple.");
  } catch (err) {
    const data = isAxiosError(err) ? err.response?.data : undefined;
    const message =
      data?.error?.message ??
      data?.message ??
      "Couldn't connect Apple. Sign in with Apple again to retry.";
    toast.error(message);
  }
}

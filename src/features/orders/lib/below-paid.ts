import type { AxiosError } from "axios";

/**
 * An edit that would take an order below what's been paid. The backend
 * refuses it (code ORDER_BELOW_PAID) unless the difference is kept as the
 * customer's store credit; this carries the amounts so the page can offer
 * that.
 */
export class BelowPaidError extends Error {
  constructor(
    message: string,
    readonly paidMinor: number,
    readonly totalMinor: number,
    readonly extraMinor: number,
  ) {
    super(message);
    this.name = "BelowPaidError";
  }
}

/**
 * An edit that would take a paid order above what's been paid (more of an
 * item, or a new one). The backend refuses it (code ORDER_WILL_OWE) unless
 * it's accepted that the order goes back to awaiting payment for the
 * difference; this carries the amounts so the page can ask.
 */
export class OrderWillOweError extends Error {
  constructor(
    message: string,
    readonly paidMinor: number,
    readonly totalMinor: number,
    readonly owedMinor: number,
  ) {
    super(message);
    this.name = "OrderWillOweError";
  }
}

type ErrorFields = {
  code?: string;
  message?: string | string[];
  paidMinor?: number;
  totalMinor?: number;
  extraMinor?: number;
  owedMinor?: number;
};

/** The API's error body: { status: "error", error: { message, code, ... } }. */
type ErrorBody = ErrorFields & { error?: ErrorFields };

/** The error an order edit's request failed with, as a BelowPaidError or
 * OrderWillOweError when that's why. */
export function orderEditError(err: unknown): Error {
  const e = err as AxiosError<ErrorBody>;
  const body = e.response?.data;
  const fields: ErrorFields | undefined = body?.error ?? body;
  const raw = fields?.message ?? e.message;
  const message = Array.isArray(raw) ? raw[0] : raw;
  if (fields?.code === "ORDER_BELOW_PAID") {
    return new BelowPaidError(
      message ?? "That takes the order below what's been paid.",
      Number(fields.paidMinor ?? 0),
      Number(fields.totalMinor ?? 0),
      Number(fields.extraMinor ?? 0),
    );
  }
  if (fields?.code === "ORDER_WILL_OWE") {
    return new OrderWillOweError(
      message ?? "That takes the order above what's been paid.",
      Number(fields.paidMinor ?? 0),
      Number(fields.totalMinor ?? 0),
      Number(fields.owedMinor ?? 0),
    );
  }
  return new Error(message ?? "Something went wrong.");
}

/** The query string that keeps the difference as store credit. */
export const keepAsCredit = (keep?: boolean) =>
  keep ? "?keepExtraAsCredit=true" : "";

/** What a paid order's edit was accepted to do: keep the difference as
 * store credit, or owe more. */
export type PaidEditFlags = {
  keepExtraAsCredit?: boolean;
  acceptOwing?: boolean;
};

/** The query string for PaidEditFlags. */
export const paidEditQuery = (flags: PaidEditFlags = {}) => {
  const q = new URLSearchParams();
  if (flags.keepExtraAsCredit) q.set("keepExtraAsCredit", "true");
  if (flags.acceptOwing) q.set("acceptOwing", "true");
  const s = q.toString();
  return s ? `?${s}` : "";
};

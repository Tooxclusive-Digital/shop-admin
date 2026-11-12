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

type ErrorFields = {
  code?: string;
  message?: string | string[];
  paidMinor?: number;
  totalMinor?: number;
  extraMinor?: number;
};

/** The API's error body: { status: "error", error: { message, code, ... } }. */
type ErrorBody = ErrorFields & { error?: ErrorFields };

/** The error an order edit's request failed with, as a BelowPaidError
 * when that's why. */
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
  return new Error(message ?? "Something went wrong.");
}

/** The query string that keeps the difference as store credit. */
export const keepAsCredit = (keep?: boolean) =>
  keep ? "?keepExtraAsCredit=true" : "";

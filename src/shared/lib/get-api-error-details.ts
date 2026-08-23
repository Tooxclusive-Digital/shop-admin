/**
 * Structured sibling of getApiErrorMessage — extracts the full error
 * object (message + code + whatever else the backend attached, e.g.
 * QUOTA_LIMIT's quota/current/limit/currentPlan, PLAN_LIMIT's
 * feature/requiredPlan) instead of collapsing it to a plain string.
 * Needed because ResponseInterceptor wraps errors as
 * `{ status: 'error', error: { message, code, ...extra } }`.
 */
export type ApiErrorDetails = {
  message: string;
  code?: string;
  [key: string]: unknown;
};

export function getApiErrorDetails(e: unknown): ApiErrorDetails | null {
  const err = e as {
    response?: { data?: { error?: Record<string, unknown> } };
  };
  const error = err?.response?.data?.error;
  if (!error || typeof error.message !== "string") return null;

  return error as ApiErrorDetails;
}

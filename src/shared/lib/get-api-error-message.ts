/**
 * Extracts the human-readable message from a backend error response.
 *
 * The backend's ResponseInterceptor wraps errors as
 * `{ status: 'error', error: { message } }` — NOT `{ message }` — so code
 * that reads `e.response.data.message` directly silently falls back to a
 * generic message. Use this instead of hand-rolling the chain per hook.
 */
export function getApiErrorMessage(
  e: unknown,
  fallback = "Something went wrong",
): string {
  const err = e as {
    response?: { data?: { error?: { message?: string }; message?: string } };
    message?: string;
  };
  return (
    err?.response?.data?.error?.message ??
    err?.response?.data?.message ??
    err?.message ??
    fallback
  );
}

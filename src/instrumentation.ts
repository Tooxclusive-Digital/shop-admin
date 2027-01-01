import type { Instrumentation } from "next";
import { sendPageError } from "@/shared/errors/send-page-error";

/** A page, route or action failed on the server: Next calls this. */
export const onRequestError: Instrumentation.onRequestError = async (
  thrown,
  request,
  context,
) => {
  const error = thrown instanceof Error ? thrown : new Error(String(thrown));
  // They closed the page before it was ready.
  if (error.name === "ResponseAborted" || error.name === "AbortError") return;
  if (error.message === "aborted") return;

  const header = (name: string) => {
    const value = request.headers[name];
    return (Array.isArray(value) ? value[0] : value) ?? null;
  };
  const { cause } = error;

  await sendPageError({
    where: "server",
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack,
      digest: "digest" in error ? String(error.digest) : undefined,
      cause:
        cause instanceof Error
          ? cause.message || String("code" in cause ? cause.code : cause.name)
          : undefined,
    },
    host: header("x-forwarded-host") ?? header("host"),
    method: request.method,
    path: request.path,
    route: context.routePath,
    userAgent: header("user-agent"),
    cookie: header("cookie"),
  });
};

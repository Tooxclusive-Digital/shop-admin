/* eslint-disable @typescript-eslint/no-explicit-any */
import { isAxiosError } from "axios";

export function extractErrorMessage(error: unknown): string {
  if (isAxiosError(error) && error.response) {
    const responseData = error.response.data;
    if (
      responseData?.error?.message &&
      Array.isArray(responseData.error.message) &&
      responseData.error.message.every((item: { error: any }) => item.error)
    ) {
      return responseData.error.message
        .map((item: { error: any }) => item.error)
        .join(" | ");
    }

    // Nest's own exceptions (and the demo's "Locked in the demo") put the
    // message at the top level, not under `error`; without this fallback
    // they all read as a generic server error.
    const topLevel =
      typeof responseData?.message === "string" ? responseData.message : null;
    return (
      responseData?.error?.message ||
      topLevel ||
      "An unexpected server error occurred."
    );
  }

  return typeof error === "string" ? error : "An unknown error occurred.";
}

/* eslint-disable react-hooks/refs */
// features/subscriptions/hooks/use-paystack-checkout.ts
import { useCallback, useRef } from "react";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import { useVerifySubscription } from "./use-subscriptions";

type PaystackTransaction = { trxref: string };
type PaystackPopupInstance = {
  resumeTransaction: (
    accessCode: string,
    options: {
      onSuccess: (transaction: PaystackTransaction) => void;
      onCancel: () => void;
      onError: (err: { message: string }) => void;
    },
  ) => void;
};

declare global {
  interface Window {
    PaystackPop?: new () => PaystackPopupInstance;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadPaystackScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.PaystackPop) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v2/inline.js";
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null; // allow retry on next call
      reject(new Error("Failed to load Paystack checkout"));
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

type CheckoutCallbacks = {
  onSuccess?: () => void;
  onCancel?: () => void;
  onError?: (message: string) => void;
};

export function usePaystackCheckout(
  session: Session | null,
  axios: AxiosInstance,
) {
  const verifySubscription = useVerifySubscription(session, axios);
  // avoids a stale-closure trap if resumeCheckout is called again before
  // React re-renders with a fresh verifySubscription reference
  const verifyRef = useRef(verifySubscription);
  verifyRef.current = verifySubscription;

  const resumeCheckout = useCallback(
    async (accessCode: string, callbacks: CheckoutCallbacks = {}) => {
      try {
        await loadPaystackScript();
      } catch (err) {
        callbacks.onError?.(
          err instanceof Error
            ? err.message
            : "Failed to load Paystack checkout",
        );
        return;
      }

      if (!window.PaystackPop) {
        callbacks.onError?.("Paystack checkout is unavailable right now.");
        return;
      }

      const popup = new window.PaystackPop();

      popup.resumeTransaction(accessCode, {
        onSuccess: async (transaction) => {
          try {
            await verifyRef.current.mutateAsync(transaction.trxref);
            callbacks.onSuccess?.();
          } catch (err) {
            callbacks.onError?.(
              "Payment received but we couldn't confirm it yet — refresh in a moment." +
                (err instanceof Error ? ` (${err.message})` : ""),
            );
          }
        },
        onCancel: () => callbacks.onCancel?.(),
        onError: (err) => callbacks.onError?.(err.message),
      });
    },
    [],
  );

  return { resumeCheckout, isVerifying: verifySubscription.isPending };
}

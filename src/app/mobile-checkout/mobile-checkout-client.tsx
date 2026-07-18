"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

// Public, unauthenticated by design — this page only runs Paystack's own
// checkout JS and reports the raw outcome back to whatever embedded it
// (mobile's WebView) via postMessage. It never calls our API directly;
// mobile calls its own already-authenticated verify endpoint once it
// receives the "success" message. accessCode is short-lived and scoped
// to a single Paystack transaction server-side, so there's nothing
// sensitive exposed by making this route public.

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

function postToNative(payload: Record<string, unknown>) {
  const message = JSON.stringify(payload);
  // @ts-expect-error injected by react-native-webview
  window.ReactNativeWebView?.postMessage(message);
}

function loadPaystackScript(): Promise<void> {
  if (window.PaystackPop) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v2/inline.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Paystack checkout"));
    document.body.appendChild(script);
  });
}

export function MobileCheckoutClient() {
  const searchParams = useSearchParams();
  const accessCode = searchParams.get("accessCode");
  // The reference is already known server-side at initiate time (it's
  // generated before Paystack is even called), so we pass it through
  // here rather than trusting Paystack's callback payload for it —
  // inline.js's success payload shape (trxref vs reference) has proven
  // inconsistent, and this transaction's own reference never changes.
  const reference = searchParams.get("reference");
  const [status, setStatus] = useState<"loading" | "stuck" | "error">("loading");
  const startedRef = useRef(false);

  useEffect(() => {
    if (!accessCode || !reference || startedRef.current) return;
    startedRef.current = true;

    // Paystack's popup overlay can occasionally fail to mount inside an
    // embedded WebView (viewport/sandboxing quirks) without ever calling
    // any of its own callbacks — with no timeout, the user is stuck on
    // "Loading checkout…" forever with no way out but the native modal's
    // own close button. This surfaces a retry instead of a silent hang.
    const stuckTimer = setTimeout(() => setStatus("stuck"), 10000);

    loadPaystackScript()
      .then(() => {
        if (!window.PaystackPop) {
          clearTimeout(stuckTimer);
          setStatus("error");
          postToNative({ type: "error", message: "Paystack checkout unavailable" });
          return;
        }

        const popup = new window.PaystackPop();
        popup.resumeTransaction(accessCode, {
          onSuccess: (_transaction) => {
            clearTimeout(stuckTimer);
            postToNative({ type: "success", reference });
          },
          onCancel: () => {
            clearTimeout(stuckTimer);
            postToNative({ type: "cancel" });
          },
          onError: (err) => {
            clearTimeout(stuckTimer);
            setStatus("error");
            postToNative({ type: "error", message: err.message });
          },
        });
      })
      .catch((err: Error) => {
        clearTimeout(stuckTimer);
        setStatus("error");
        postToNative({ type: "error", message: err.message });
      });

    return () => clearTimeout(stuckTimer);
  }, [accessCode, reference]);

  if (!accessCode || !reference) {
    return <Centered>Missing checkout session.</Centered>;
  }

  if (status === "error") {
    return <Centered>Something went wrong loading checkout.</Centered>;
  }

  if (status === "stuck") {
    return (
      <Centered>
        <div style={{ textAlign: "center" }}>
          <p>Checkout is taking longer than expected.</p>
          <button
            onClick={() => postToNative({ type: "cancel" })}
            style={{
              marginTop: 12,
              padding: "8px 16px",
              borderRadius: 8,
              border: "1px solid #ccc",
              background: "#fff",
            }}
          >
            Close and try again
          </button>
        </div>
      </Centered>
    );
  }

  return <Centered>Loading checkout…</Centered>;
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        fontFamily: "sans-serif",
        color: "#555",
      }}
    >
      {children}
    </div>
  );
}

"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

/**
 * Zuri's open/close state used to live entirely inside AdminTopNav (the
 * sparkle icon owned both the boolean and the panel). Lifted out here so
 * a second entry point — the Overview page's "ask Zuri" input — can also
 * open the same panel and hand it a question to send immediately,
 * without the two places duplicating chat state or opening two panels.
 */
type ZuriPanelContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Set right before opening from an external entry point; ZuriPanel
   * consumes and clears it once sent so a later manual open doesn't
   * replay a stale question. */
  pendingMessage: string | null;
  openWithMessage: (message: string) => void;
  clearPendingMessage: () => void;
};

const ZuriPanelContext = createContext<ZuriPanelContextValue | null>(null);

export function ZuriPanelProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);

  const openWithMessage = (message: string) => {
    setPendingMessage(message);
    setOpen(true);
  };

  const clearPendingMessage = () => setPendingMessage(null);

  return (
    <ZuriPanelContext.Provider
      value={{ open, setOpen, pendingMessage, openWithMessage, clearPendingMessage }}
    >
      {children}
    </ZuriPanelContext.Provider>
  );
}

export function useZuriPanel() {
  const ctx = useContext(ZuriPanelContext);
  if (!ctx) {
    throw new Error("useZuriPanel must be used within a ZuriPanelProvider");
  }
  return ctx;
}

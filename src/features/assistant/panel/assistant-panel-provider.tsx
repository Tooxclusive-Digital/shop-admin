"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import {
  panelAllowedOn,
  type AssistantSelection,
} from "./page-context";

/** Remembered on this device: whether the panel was open. */
const OPEN_KEY = "assistant-panel-open";
/** The panel's width; the page gives up this much from 1280px. */
export const PANEL_WIDTH_PX = 400;

type OpenOptions = {
  /** Rows ticked in a table, attached to the next question. */
  selection?: AssistantSelection;
  /** Asked straight away. */
  question?: string;
};

type AssistantPanelValue = {
  /** Whether this page has the panel at all. */
  available: boolean;
  open: boolean;
  /** The panel's own chat, kept across pages; none for a new chat. */
  chatId?: string;
  selection?: AssistantSelection;
  /** A question to ask once the panel is ready, then cleared. */
  pendingQuestion?: string;
  openPanel: (options?: OpenOptions) => void;
  closePanel: () => void;
  togglePanel: () => void;
  setChatId: (id: string | undefined) => void;
  clearSelection: () => void;
  takePendingQuestion: () => string | undefined;
};

const AssistantPanelContext = createContext<AssistantPanelValue | null>(null);

/**
 * The AI Assistant beside every page (workspace/docs/assistant-actions/
 * plan.md, phase 1): open or closed, its chat, and rows attached from a
 * table. It lives in the admin layout, so the chat stays put as the
 * merchant moves between pages. ⌘J (Ctrl J) opens and closes it.
 */
export function AssistantPanelProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const available = panelAllowedOn(pathname);
  const [open, setOpen] = useState(false);
  const [chatId, setChatId] = useState<string | undefined>();
  const [selection, setSelection] = useState<AssistantSelection>();
  const [pendingQuestion, setPendingQuestion] = useState<string>();

  // Back as it was on this device.
  useEffect(() => {
    try {
      if (localStorage.getItem(OPEN_KEY) === "1") setOpen(true);
    } catch {
      // Storage unavailable: starts closed.
    }
  }, []);

  const remember = (value: boolean) => {
    try {
      localStorage.setItem(OPEN_KEY, value ? "1" : "0");
    } catch {
      // Storage unavailable: forgotten on reload.
    }
  };

  const openPanel = useCallback((options?: OpenOptions) => {
    setOpen(true);
    remember(true);
    if (options?.selection) setSelection(options.selection);
    if (options?.question) setPendingQuestion(options.question);
  }, []);

  const closePanel = useCallback(() => {
    setOpen(false);
    remember(false);
  }, []);

  const togglePanel = useCallback(() => {
    setOpen((was) => {
      remember(!was);
      return !was;
    });
  }, []);

  const takePendingQuestion = useCallback(() => {
    const question = pendingQuestion;
    if (question) setPendingQuestion(undefined);
    return question;
  }, [pendingQuestion]);

  // ⌘J / Ctrl+J from anywhere it's allowed.
  useEffect(() => {
    if (!available) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        togglePanel();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [available, togglePanel]);

  // From 1280px the page gives the panel its room (globals.css,
  // .admin-main); narrower, the panel slides over it.
  const showing = available && open;
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--assistant-panel-push",
      showing ? `${PANEL_WIDTH_PX}px` : "0px",
    );
  }, [showing]);

  const value = useMemo<AssistantPanelValue>(
    () => ({
      available,
      open: showing,
      chatId,
      selection,
      pendingQuestion,
      openPanel,
      closePanel,
      togglePanel,
      setChatId,
      clearSelection: () => setSelection(undefined),
      takePendingQuestion,
    }),
    [
      available,
      showing,
      chatId,
      selection,
      pendingQuestion,
      openPanel,
      closePanel,
      togglePanel,
      takePendingQuestion,
    ],
  );

  return (
    <AssistantPanelContext.Provider value={value}>
      {children}
    </AssistantPanelContext.Provider>
  );
}

/** The panel's controls; null outside the admin layout (no panel there). */
export function useAssistantPanel() {
  return useContext(AssistantPanelContext);
}

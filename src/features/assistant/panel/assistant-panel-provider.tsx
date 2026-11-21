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
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { panelAllowedOn, type AssistantSelection } from "./page-context";

/** Remembered on this device: whether the panel was open. */
const OPEN_KEY = "assistant:panel-open";
/** The panel's width; the page gives up this much beside it. */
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
  // Remembered on this device (usePersistedState reads it without a
  // second render on load).
  const [open, setOpen] = usePersistedState(OPEN_KEY, false);
  const [chatId, setChatId] = useState<string | undefined>();
  const [selection, setSelection] = useState<AssistantSelection>();
  const [pendingQuestion, setPendingQuestion] = useState<string>();

  const openPanel = useCallback(
    (options?: OpenOptions) => {
      setOpen(true);
      if (options?.selection) setSelection(options.selection);
      if (options?.question) setPendingQuestion(options.question);
    },
    [setOpen],
  );

  const closePanel = useCallback(() => setOpen(false), [setOpen]);

  const togglePanel = useCallback(() => setOpen(!open), [open, setOpen]);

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

  // The page gives the panel its room (globals.css, .admin-main), and the
  // sidebar narrows to its icons (useNavRail).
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

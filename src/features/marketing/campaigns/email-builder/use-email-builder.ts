"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { useGetCampaign } from "../hooks/use-campaigns";
import { useGetEmailSenderConfig } from "@/features/settings/email-config/hooks/use-email-sender-config";
import {
  cloneBlock,
  newBlock,
  parseContent,
  serializeContent,
  type BlockType,
  type EmailBlock,
  type EmailContent,
  type EmailSettings,
} from "./content";

export type SaveState = "saved" | "unsaved" | "saving" | "error";

const AUTOSAVE_MS = 800;

/**
 * The builder's state: the email being edited, the selected block, and
 * autosave to the campaign draft. The content is local once loaded: saves
 * refetch the campaign, but never overwrite what is being edited.
 */
export function useEmailBuilder(campaignId: string) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  const campaignQuery = useGetCampaign(session, axios, campaignId);
  const campaign = campaignQuery.data;
  const configQuery = useGetEmailSenderConfig(
    session,
    axios,
    campaign?.storeId ?? null,
  );
  const sender = configQuery.data ?? null;

  const [content, setContent] = useState<EmailContent | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("saved");

  // ── Seed once, when the campaign and its email settings are in ──
  const seeded = useRef(false);
  const lastSaved = useRef<string | null>(null);
  useEffect(() => {
    if (seeded.current || !campaign || configQuery.isLoading) return;
    seeded.current = true;
    const parsed = parseContent(campaign.contentJson, sender?.brandColor);
    lastSaved.current = serializeContent(parsed);
    // Seeded once from the loaded campaign; local from then on.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setContent(parsed);
  }, [campaign, configQuery.isLoading, sender?.brandColor]);

  // ── Autosave ──────────────────────────────────────────────
  const latest = useRef<EmailContent | null>(null);
  /** True once the email on the server matches `next`. */
  const save = useCallback(
    async (next: EmailContent): Promise<boolean> => {
      const json = serializeContent(next);
      if (json === lastSaved.current) {
        setSaveState("saved");
        return true;
      }
      setSaveState("saving");
      try {
        await axios.patch(`/api/campaigns/${campaignId}`, {
          contentJson: json,
        });
        lastSaved.current = json;
        // Edited again while this was saving: the autosave effect has
        // that in hand, so don't claim "saved".
        setSaveState(
          latest.current && serializeContent(latest.current) !== json
            ? "unsaved"
            : "saved",
        );
        return true;
      } catch (err) {
        setSaveState("error");
        toast.error(getApiErrorMessage(err) || "Couldn't save the email");
        return false;
      }
    },
    [axios, campaignId],
  );

  useEffect(() => {
    latest.current = content;
  }, [content]);

  useEffect(() => {
    if (!content || !seeded.current) return;
    if (serializeContent(content) === lastSaved.current) return;
    // Compared with what the server has, which only a ref knows.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaveState("unsaved");
    const t = setTimeout(() => save(content), AUTOSAVE_MS);
    return () => clearTimeout(t);
  }, [content, save]);

  // Save what's pending on the way out, and warn before closing the tab.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (
        latest.current &&
        serializeContent(latest.current) !== lastSaved.current
      ) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      if (
        latest.current &&
        serializeContent(latest.current) !== lastSaved.current
      ) {
        void save(latest.current);
      }
      qc.invalidateQueries({ queryKey: ["campaigns"] });
    };
  }, [save, qc]);

  /** Save now; false if it couldn't be saved. */
  const flush = useCallback(async (): Promise<boolean> => {
    return latest.current ? save(latest.current) : true;
  }, [save]);

  // ── Edits ─────────────────────────────────────────────────
  const update = useCallback(
    (fn: (c: EmailContent) => EmailContent) =>
      setContent((c) => (c ? fn(c) : c)),
    [],
  );

  const addBlock = useCallback(
    (type: BlockType, index?: number) => {
      const block = newBlock(type);
      update((c) => {
        const blocks = [...c.blocks];
        const at =
          index ??
          (selectedId
            ? blocks.findIndex((b) => b.id === selectedId) + 1
            : blocks.length);
        blocks.splice(Math.max(0, Math.min(at, blocks.length)), 0, block);
        return { ...c, blocks };
      });
      setSelectedId(block.id);
      return block.id;
    },
    [update, selectedId],
  );

  const moveBlock = useCallback(
    (from: number, to: number) =>
      update((c) => {
        if (from === to || from < 0 || to < 0) return c;
        const blocks = [...c.blocks];
        const [moved] = blocks.splice(from, 1);
        blocks.splice(Math.min(to, blocks.length), 0, moved);
        return { ...c, blocks };
      }),
    [update],
  );

  const updateBlock = useCallback(
    <T extends EmailBlock>(id: string, patch: Partial<T>) =>
      update((c) => ({
        ...c,
        blocks: c.blocks.map((b) =>
          b.id === id ? ({ ...b, ...patch } as EmailBlock) : b,
        ),
      })),
    [update],
  );

  const duplicateBlock = useCallback(
    (id: string) => {
      const original = content?.blocks.find((b) => b.id === id);
      if (!original) return;
      const copy = cloneBlock(original);
      update((c) => {
        const i = c.blocks.findIndex((b) => b.id === id);
        if (i < 0) return c;
        const blocks = [...c.blocks];
        blocks.splice(i + 1, 0, copy);
        return { ...c, blocks };
      });
      setSelectedId(copy.id);
    },
    [update, content],
  );

  const removeBlock = useCallback(
    (id: string) => {
      const index = content?.blocks.findIndex((b) => b.id === id) ?? -1;
      if (!content || index < 0) return;
      const block = content.blocks[index];
      update((c) => ({ ...c, blocks: c.blocks.filter((b) => b.id !== id) }));
      setSelectedId((s) => (s === id ? null : s));
      toast("Block removed", {
        action: {
          label: "Undo",
          onClick: () => {
            update((c) => {
              if (c.blocks.some((b) => b.id === block.id)) return c;
              const blocks = [...c.blocks];
              blocks.splice(Math.min(index, blocks.length), 0, block);
              return { ...c, blocks };
            });
            setSelectedId(block.id);
          },
        },
      });
    },
    [update, content],
  );

  const updateSettings = useCallback(
    (patch: Partial<EmailSettings>) =>
      update((c) => ({ ...c, settings: { ...c.settings, ...patch } })),
    [update],
  );

  const selected = content?.blocks.find((b) => b.id === selectedId) ?? null;

  return {
    campaign,
    sender,
    isLoading: campaignQuery.isLoading || (!content && !campaignQuery.isError),
    isError: campaignQuery.isError,
    content,
    selected,
    selectedId,
    setSelectedId,
    saveState,
    flush,
    addBlock,
    moveBlock,
    updateBlock,
    duplicateBlock,
    removeBlock,
    updateSettings,
  };
}

/**
 * The email exactly as it will be sent, from the backend's renderer, for
 * the Preview view. Follows the content with a short delay.
 */
export function useEmailPreview(
  storeId: string | null | undefined,
  content: EmailContent | null,
  extra: { subject?: string | null; previewText?: string | null },
  enabled: boolean,
) {
  const axios = useAxiosAuth();
  const json = content ? serializeContent(content) : null;
  const [debounced, setDebounced] = useState(json);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(json), 400);
    return () => clearTimeout(t);
  }, [json]);

  return useQuery({
    queryKey: [
      "campaign-preview",
      storeId,
      debounced,
      extra.subject,
      extra.previewText,
    ],
    enabled: enabled && !!storeId && !!debounced,
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<{ html: string; missingProducts: string[] }> => {
      const res = await axios.post("/api/campaigns/preview", {
        storeId,
        contentJson: debounced,
        subject: extra.subject ?? null,
        previewText: extra.previewText ?? null,
      });
      return res.data.data;
    },
  });
}

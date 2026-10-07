"use client";

import { useCallback, useEffect, useState } from "react";
import {
  PresignedUpload,
  sanitizeFileName,
  uploadToS3PutWithProgress,
} from "@/lib/s3-upload";

/**
 * A product's one video: picked here, checked before anything uploads,
 * and uploaded on save with progress (a 30 MB clip takes a while on a
 * shop's connection). The backend checks the type and size again.
 */

export const VIDEO_TYPES = ["video/mp4", "video/webm"];
export const MAX_VIDEO_MB = 50;
export const MAX_VIDEO_SECONDS = 60;
/** Above this the clip still saves, with a note that it's heavy on data. */
const HEAVY_VIDEO_MB = 20;

export const isVideoMime = (mimeType?: string | null) =>
  (mimeType ?? "").toLowerCase().startsWith("video/");

export type PendingVideo = {
  file: File;
  previewUrl: string;
  seconds: number;
};

export type VideoDto = {
  key?: string;
  url: string;
  fileName?: string;
  mimeType: string;
  altText?: string;
};

function readDuration(url: string) {
  return new Promise<number>((resolve, reject) => {
    const el = document.createElement("video");
    el.preload = "metadata";
    el.muted = true;
    el.onloadedmetadata = () => resolve(el.duration);
    el.onerror = () => reject(new Error("unreadable"));
    el.src = url;
  });
}

export function formatVideoMeta(seconds?: number, bytes?: number) {
  const parts: string[] = [];
  if (seconds && Number.isFinite(seconds)) {
    const s = Math.round(seconds);
    parts.push(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
  }
  if (bytes) parts.push(`${(bytes / 1024 / 1024).toFixed(1)} MB`);
  return parts.join(" · ");
}

export function useProductVideo() {
  const [pending, setPending] = useState<PendingVideo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(
    () => () => {
      if (pending) URL.revokeObjectURL(pending.previewUrl);
    },
    [pending],
  );

  const pick = useCallback(async (file: File) => {
    setError(null);
    if (!VIDEO_TYPES.includes(file.type)) {
      setError("Use an MP4 or WebM video. A .mov can be exported as MP4.");
      return;
    }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      setError(
        `That video is ${(file.size / 1024 / 1024).toFixed(0)} MB. Videos can be up to ${MAX_VIDEO_MB} MB.`,
      );
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    let seconds: number;
    try {
      seconds = await readDuration(previewUrl);
    } catch {
      URL.revokeObjectURL(previewUrl);
      setError("This video can’t be played in a browser. Export it as MP4.");
      return;
    }
    if (seconds > MAX_VIDEO_SECONDS + 0.5) {
      URL.revokeObjectURL(previewUrl);
      setError(
        `That video is ${Math.round(seconds)} seconds. Keep it to ${MAX_VIDEO_SECONDS} seconds or less.`,
      );
      return;
    }

    setPending({ file, previewUrl, seconds });
  }, []);

  const clear = useCallback(() => {
    setPending(null);
    setError(null);
    setProgress(null);
  }, []);

  /** Uploads the picked video and returns its gallery entry. */
  const upload = useCallback(
    async (
      presign: (files: File[]) => Promise<PresignedUpload[]>,
      altText: string,
    ): Promise<VideoDto | null> => {
      if (!pending) return null;
      const [u] = await presign([pending.file]);
      if (!u) throw new Error("Failed to create upload URL");
      setProgress(0);
      try {
        await uploadToS3PutWithProgress(u.uploadUrl, pending.file, setProgress);
      } finally {
        setProgress(null);
      }
      return {
        key: u.key,
        url: u.url,
        fileName: sanitizeFileName(pending.file.name || "video.mp4"),
        mimeType: pending.file.type,
        altText,
      };
    },
    [pending],
  );

  const heavy = !!pending && pending.file.size > HEAVY_VIDEO_MB * 1024 * 1024;

  return { pending, error, setError, progress, heavy, pick, clear, upload };
}

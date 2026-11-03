"use client";

import { AppImage } from "@/shared/ui/app-image";
import * as React from "react";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import { ChevronDown, ChevronUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  MediaLibrary,
  type MediaItem,
} from "@/features/content/files/ui/media-library";
import { ABOUT_FEATURE_ICONS, type AboutFeature } from "./about-feature-icons";
import { useStableKeys } from "./use-stable-keys";

const MAX_FEATURES = 6;

/**
 * The features beside the image in the About split's "features" style:
 * each an icon (from the set, or an uploaded one) over a line of text.
 */
export function AboutFeaturesEditor({
  features,
  onChange,
}: {
  features: AboutFeature[];
  onChange: (next: AboutFeature[]) => void;
}) {
  const { data: session } = useSession();
  const [uploadingFor, setUploadingFor] = React.useState<number | null>(null);

  const { keys, swap, removeAt } = useStableKeys(features.length);

  const patch = (i: number, changes: Partial<AboutFeature>) =>
    onChange(features.map((f, j) => (j === i ? { ...f, ...changes } : f)));

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= features.length) return;
    const next = [...features];
    [next[i], next[j]] = [next[j], next[i]];
    swap(i, j);
    onChange(next);
  };

  const pickUpload = (items: MediaItem[]) => {
    const url = items[0]?.url;
    if (url && uploadingFor != null) patch(uploadingFor, { iconSrc: url });
    setUploadingFor(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium">Features</div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={features.length >= MAX_FEATURES}
          onClick={() =>
            onChange([...features, { icon: "sparkles", text: "" }])
          }
        >
          <Plus className="size-4" />
          Add
        </Button>
      </div>

      {features.length === 0 ? (
        <div className="rounded-md border border-dashed p-3 text-[11px] text-muted-foreground">
          Add two to four short lines, like &ldquo;Organic, all-natural
          ingredients&rdquo;, each with an icon.
        </div>
      ) : null}

      {features.map((f, i) => (
        <motion.div
          key={keys[i] ?? i}
          layout
          transition={{ type: "spring", stiffness: 500, damping: 38 }}
          className="space-y-2.5 rounded-lg border bg-card p-3"
        >
          <div className="flex items-center gap-2">
            <Input
              value={f.text}
              placeholder="e.g. Formulated for all skin types"
              onChange={(e) => patch(i, { text: e.target.value })}
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7 shrink-0"
              aria-label="Move up"
              disabled={i === 0}
              onClick={() => move(i, -1)}
            >
              <ChevronUp className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7 shrink-0"
              aria-label="Move down"
              disabled={i === features.length - 1}
              onClick={() => move(i, 1)}
            >
              <ChevronDown className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
              aria-label="Remove feature"
              onClick={() => {
                removeAt(i);
                onChange(features.filter((_, j) => j !== i));
              }}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>

          {f.iconSrc ? (
            <div className="flex items-center gap-3">
              <AppImage
                width={40}
                height={40}
                src={f.iconSrc}
                alt=""
                className="size-10 rounded border bg-background object-contain p-1"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setUploadingFor(i)}
              >
                Change
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => patch(i, { iconSrc: undefined })}
              >
                Use an icon from the set
              </Button>
            </div>
          ) : (
            <div
              role="radiogroup"
              aria-label="Icon"
              className="flex flex-wrap gap-1"
            >
              {ABOUT_FEATURE_ICONS.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={f.icon === key}
                  title={label}
                  aria-label={label}
                  onClick={() => patch(i, { icon: key })}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-md border transition-colors",
                    f.icon === key
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.5} />
                </button>
              ))}
              <button
                type="button"
                title="Upload your own"
                aria-label="Upload your own icon"
                onClick={() => setUploadingFor(i)}
                className="flex size-8 items-center justify-center rounded-md border border-dashed text-muted-foreground transition-colors hover:text-foreground"
              >
                <ImagePlus className="size-4" strokeWidth={1.5} />
              </button>
            </div>
          )}
        </motion.div>
      ))}

      <MediaLibrary
        open={uploadingFor != null}
        onClose={() => setUploadingFor(null)}
        onSelect={pickUpload}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />
    </div>
  );
}

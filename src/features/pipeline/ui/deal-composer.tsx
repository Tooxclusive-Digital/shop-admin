"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  FileText,
  Loader2,
  MapPin,
  MessageCircle,
  Paperclip,
  Phone,
  StickyNote,
  X,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { uploadDealAttachment } from "../api/pipeline.api";
import { useAssignableUsers, useCreateActivity } from "../hooks/use-pipeline";
import type {
  Collaborator,
  LoggableType,
  Person,
} from "../types/pipeline.type";
import { addDays, lagosToday, snoozeChoices } from "../utils/follow-up-dates";
import { DayPickerButton } from "./day-picker-button";
import { TONES } from "../config/activity-colors";

const TABS: {
  type: LoggableType;
  label: string;
  icon: React.ReactNode;
  tone: string;
}[] = [
  { type: "note", label: "Note", icon: <StickyNote />, tone: TONES.note.icon },
  { type: "call", label: "Call", icon: <Phone />, tone: TONES.call.icon },
  {
    type: "whatsapp",
    label: "WhatsApp",
    icon: <MessageCircle />,
    tone: TONES.whatsapp.icon,
  },
  { type: "visit", label: "Visit", icon: <MapPin />, tone: TONES.visit.icon },
  {
    type: "follow_up",
    label: "Follow-up",
    icon: <CalendarDays />,
    tone: TONES.follow_up.icon,
  },
];

const PLACEHOLDERS: Record<LoggableType, string> = {
  note: "What happened? Paste a screenshot or drop files here.",
  call: "What did you talk about?",
  whatsapp: "What was said? Paste a screenshot of the chat.",
  instagram: "What was said? Paste a screenshot of the chat.",
  email: "What was said?",
  visit: "How did the visit go?",
  follow_up: "What's the next step?",
};

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = "image/*,audio/*,application/pdf";

type Upload = {
  id: string;
  file: File;
  preview: string | null;
  status: "uploading" | "done" | "failed";
  result?: { key: string; name: string; contentType: string };
};

export type DealComposerHandle = { startLog: (type: LoggableType) => void };

/** Who a follow-up can be for: the people on the deal. */
type DealPeopleProp = {
  storeId: string;
  owner: Person | null;
  collaborators: Collaborator[];
  /** The owner or a manager, who can hand one to someone not on it yet. */
  canAddPeople: boolean;
};

/**
 * Logging what happened on a deal. A screenshot pasted from WhatsApp is
 * the common case here, so pasting and dropping files work anywhere in
 * the box, and each file uploads the moment it's added.
 */
export const DealComposer = forwardRef<
  DealComposerHandle,
  { dealId: string; disabled?: boolean; people?: DealPeopleProp }
>(function DealComposer({ dealId, disabled, people }, ref) {
  const axios = useAxiosAuth();
  const create = useCreateActivity(dealId);
  const [type, setType] = useState<LoggableType>("note");
  const [body, setBody] = useState("");
  const [dueOn, setDueOn] = useState(() => addDays(lagosToday(), 3));
  // Who the follow-up is for; null is the owner.
  const [forUser, setForUser] = useState<string | null>(null);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    startLog: (t) => {
      setType(t);
      textRef.current?.focus();
    },
  }));

  const addFiles = (files: File[]) => {
    for (const file of files) {
      if (file.size > MAX_BYTES) {
        setUploads((u) => [
          ...u,
          {
            id: crypto.randomUUID(),
            file,
            preview: null,
            status: "failed",
          },
        ]);
        continue;
      }
      const id = crypto.randomUUID();
      const preview = file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : null;
      setUploads((u) => [...u, { id, file, preview, status: "uploading" }]);
      uploadDealAttachment(axios, dealId, file)
        .then((result) =>
          setUploads((u) =>
            u.map((x) => (x.id === id ? { ...x, status: "done", result } : x)),
          ),
        )
        .catch(() =>
          setUploads((u) =>
            u.map((x) => (x.id === id ? { ...x, status: "failed" } : x)),
          ),
        );
    }
  };

  const remove = (id: string) =>
    setUploads((u) => {
      const gone = u.find((x) => x.id === id);
      if (gone?.preview) URL.revokeObjectURL(gone.preview);
      return u.filter((x) => x.id !== id);
    });

  const isFollowUp = type === "follow_up";
  const uploading = uploads.some((u) => u.status === "uploading");
  const ready = uploads.filter((u) => u.status === "done");
  const canSave =
    !disabled &&
    !uploading &&
    (isFollowUp ? !!dueOn : !!body.trim() || ready.length > 0);

  const save = () => {
    if (!canSave) return;
    create.mutate(
      {
        type,
        body: body.trim() || null,
        ...(isFollowUp
          ? { dueOn, assignedToUserId: forUser }
          : { attachments: ready.map((u) => u.result!) }),
      },
      {
        onSuccess: () => {
          setBody("");
          uploads.forEach((u) => u.preview && URL.revokeObjectURL(u.preview));
          setUploads([]);
          if (isFollowUp) {
            setType("note");
            setForUser(null);
          }
        },
      },
    );
  };

  return (
    <div
      className={cn(
        "rounded-[10px] border transition-colors",
        dragOver && "border-primary bg-primary/5",
      )}
      onDragOver={(e) => {
        if (isFollowUp || !e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        setDragOver(false);
        if (isFollowUp) return;
        e.preventDefault();
        addFiles(Array.from(e.dataTransfer.files));
      }}
    >
      <div
        role="tablist"
        aria-label="What to log"
        className="flex flex-wrap gap-0.5 px-2 pt-2"
      >
        {TABS.map((t) => (
          <button
            key={t.type}
            type="button"
            role="tab"
            aria-selected={type === t.type}
            onClick={() => setType(t.type)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] transition-colors",
              type === t.type
                ? "bg-primary/10 font-semibold text-primary"
                : "font-medium text-foreground/75 hover:bg-muted",
            )}
          >
            <span aria-hidden className={cn("[&_svg]:size-3.5", t.tone)}>
              {t.icon}
            </span>
            {t.label}
          </button>
        ))}
      </div>

      <textarea
        ref={textRef}
        aria-label={TABS.find((t) => t.type === type)?.label ?? "Note"}
        rows={3}
        value={body}
        disabled={disabled}
        onChange={(e) => setBody(e.target.value)}
        onPaste={(e) => {
          if (isFollowUp) return;
          const files = Array.from(e.clipboardData.files);
          if (files.length) {
            e.preventDefault();
            addFiles(files);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
        }}
        placeholder={PLACEHOLDERS[type]}
        className="block w-full resize-none bg-transparent px-4 py-3 text-[14.5px] leading-relaxed outline-none placeholder:text-muted-foreground"
      />

      {uploads.length > 0 && (
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          {uploads.map((u) => (
            <div
              key={u.id}
              className={cn(
                "relative flex h-16 items-center gap-2 overflow-hidden rounded-lg border bg-muted pr-8",
                u.preview ? "w-24 pr-0" : "max-w-[220px] pl-2.5",
                u.status === "failed" && "border-destructive",
              )}
            >
              {u.preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={u.preview}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <>
                  <FileText className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate text-xs">{u.file.name}</span>
                </>
              )}
              {u.status === "uploading" && (
                <span className="absolute inset-0 flex items-center justify-center bg-background/60">
                  <Loader2 className="size-4 animate-spin" />
                </span>
              )}
              {u.status === "failed" && (
                <span className="absolute inset-x-0 bottom-0 bg-destructive px-1 text-center text-[10px] font-semibold text-destructive-foreground">
                  {u.file.size > MAX_BYTES ? "Over 10 MB" : "Didn't upload"}
                </span>
              )}
              <button
                type="button"
                aria-label={`Remove ${u.file.name}`}
                onClick={() => remove(u.id)}
                className="absolute top-1 right-1 inline-flex size-5 items-center justify-center rounded-full bg-background/90 text-foreground shadow-xs"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t py-2 pr-2 pl-3">
        {isFollowUp ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {people && (
              <ForPicker
                people={people}
                value={forUser}
                onChange={setForUser}
              />
            )}
            {snoozeChoices().map((c) => (
              <button
                key={c.label}
                type="button"
                aria-pressed={dueOn === c.day}
                onClick={() => setDueOn(c.day)}
                className={cn(
                  "h-8 rounded-md border px-2.5 text-[13px] transition-colors",
                  dueOn === c.day
                    ? "border-primary bg-primary/10 font-semibold text-primary"
                    : "font-medium hover:bg-muted",
                )}
              >
                {c.label}
              </button>
            ))}
            <DayPickerButton
              value={dueOn}
              onChange={setDueOn}
              className="h-8"
            />
          </div>
        ) : (
          <>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => {
                addFiles(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="ghost"
              className="text-muted-foreground"
              onClick={() => fileRef.current?.click()}
              disabled={disabled}
            >
              <Paperclip />
              Attach
            </Button>
          </>
        )}
        <span className="flex-1" />
        <Button onClick={save} disabled={!canSave} isLoading={create.isPending}>
          Save
        </Button>
      </div>
    </div>
  );
});

/**
 * Who a follow-up is for: the owner unless picked. The owner or a manager
 * can also pick someone not on the deal yet, which adds them to it.
 */
function ForPicker({
  people,
  value,
  onChange,
}: {
  people: DealPeopleProp;
  value: string | null;
  onChange: (userId: string | null) => void;
}) {
  const assignable = useAssignableUsers(
    people.canAddPeople ? people.storeId : null,
  );
  const onDeal = [
    ...(people.owner ? [{ ...people.owner, role: "Owner" }] : []),
    ...people.collaborators.map((c) => ({ id: c.id, name: c.name, role: "" })),
  ];
  const others = (assignable.data ?? []).filter(
    (u) => !onDeal.some((p) => p.id === u.id),
  );
  // Nobody to choose between: the owner it is, without a control.
  if (onDeal.length < 2 && !others.length) return null;

  const pickedId = value ?? people.owner?.id ?? "";
  const picked =
    onDeal.find((p) => p.id === pickedId) ??
    others.find((u) => u.id === pickedId);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex h-8 max-w-[180px] items-center gap-1.5 rounded-md border px-2.5 text-[13px] font-medium hover:bg-muted"
        >
          <span className="text-muted-foreground">For</span>
          <span className="truncate font-semibold">
            {picked?.name ?? "the owner"}
          </span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuRadioGroup
          value={pickedId}
          onValueChange={(id) => onChange(id === people.owner?.id ? null : id)}
        >
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
            On this deal
          </DropdownMenuLabel>
          {onDeal.map((p) => (
            <DropdownMenuRadioItem key={p.id} value={p.id}>
              <span className="truncate">{p.name}</span>
              {p.role && (
                <span className="ml-auto text-xs text-muted-foreground">
                  {p.role}
                </span>
              )}
            </DropdownMenuRadioItem>
          ))}
          {others.length > 0 && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                Also adds them to the deal
              </DropdownMenuLabel>
              {others.map((u) => (
                <DropdownMenuRadioItem key={u.id} value={u.id}>
                  <span className="truncate">{u.name}</span>
                </DropdownMenuRadioItem>
              ))}
            </>
          )}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

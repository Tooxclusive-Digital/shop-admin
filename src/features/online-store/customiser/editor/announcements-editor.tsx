"use client";

import * as React from "react";
import axios from "axios";
import { useSession } from "next-auth/react";
import { ChevronLeft, ChevronRight, Megaphone, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import { useGetDiscountCodes } from "@/features/marketing/discounts/hooks/use-discounts";
import { UploadImageModal } from "@/features/content/files/ui/upload-image-modal";
import {
  MediaLibrary,
  type MediaItem,
} from "@/features/content/files/ui/media-library";
import { useAutosaveDraft } from "../context/autosave-context";
import { LabeledChoice, LabeledInput, LabeledSwitch, Panel } from "../helpers/helpers";
import { collectionHref } from "../helpers/nav-items";
import type { DraftState } from "../types/customiser.type";
import {
  KIND_HINT,
  KIND_LABEL,
  STATUS_LABEL,
  datesLabel,
  endOfDayIso,
  nameOf,
  newAnnouncement,
  problemsOf,
  resultsLabel,
  startOfDayIso,
  statusOf,
  toDateInput,
  type Announcement,
  type AnnouncementKind,
  type AnnouncementPages,
  type AnnouncementResult,
  type AnnouncementStatus,
} from "../announcements/announcements";
import { useAnnouncementResults } from "../announcements/use-announcement-results";

const GROUPS: AnnouncementStatus[] = ["live", "scheduled", "off", "ended"];
const KINDS: AnnouncementKind[] = ["offer", "emails", "bar"];

type Category = { id: string; name: string; slug: string; parentId: string | null };

/**
 * Announcements (workspace/docs/storefront-announcements/plan.md): offer
 * popups, email sign-ups and top bar messages, each running between its
 * dates. They save to the draft like every other section, and go live
 * with Publish.
 */
export function AnnouncementsEditor({
  draft,
  setDraft,
}: {
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave, flush } = useAutosaveDraft();
  const { activeStoreId } = useStoreScope();
  const { data: results } = useAnnouncementResults(activeStoreId);

  const list = React.useMemo(() => draft.announcements ?? [], [draft.announcements]);
  const open = list.find((a) => a.id === draft.announcementOpenId) ?? null;

  const save = (next: Announcement[], debounceMs = 600) => {
    setDraft((d) => ({ ...d, announcements: next }));
    autosave({ ui: { announcements: next } }, { debounceMs });
  };

  const openOne = (id: string | null) =>
    setDraft((d) => ({ ...d, announcementOpenId: id }));

  const add = (kind: AnnouncementKind) => {
    const a = newAnnouncement(kind);
    const next = [a, ...list];
    setDraft((d) => ({ ...d, announcements: next, announcementOpenId: a.id }));
    autosave({ ui: { announcements: next } }, { debounceMs: 0 });
  };

  if (open) {
    return (
      <AnnouncementForm
        key={open.id}
        announcement={open}
        result={results?.find((r) => r.id === open.id)}
        onBack={() => openOne(null)}
        onChange={(patch, debounceMs) =>
          save(
            list.map((a) => (a.id === open.id ? { ...a, ...patch } : a)),
            debounceMs,
          )
        }
        onDuplicate={() => {
          const copy: Announcement = {
            ...open,
            id: crypto.randomUUID(),
            title: open.title ? `${open.title} (copy)` : open.title,
            enabled: false,
            startsAt: null,
            endsAt: null,
            createdAt: new Date().toISOString(),
          };
          const next = [copy, ...list];
          setDraft((d) => ({
            ...d,
            announcements: next,
            announcementOpenId: copy.id,
          }));
          autosave({ ui: { announcements: next } }, { debounceMs: 0 });
        }}
        onDelete={() => {
          const next = list.filter((a) => a.id !== open.id);
          setDraft((d) => ({
            ...d,
            announcements: next,
            announcementOpenId: null,
          }));
          autosave({ ui: { announcements: next } }, { debounceMs: 0 });
          flush({ toastOnSuccess: true });
        }}
      />
    );
  }

  return (
    <Panel
      title="Announcements"
      description="Popups and top bar messages for sales and news. Each one runs between its dates once you publish."
    >
      <NewAnnouncementMenu onPick={add} />

      {list.length === 0 ? (
        <div className="flex flex-col items-center rounded-lg border border-dashed px-4 py-10 text-center">
          <span
            aria-hidden
            className="flex size-10 items-center justify-center rounded-xl border bg-card text-muted-foreground [&_svg]:size-5"
          >
            <Megaphone />
          </span>
          <div className="mt-3 text-sm font-medium">No announcements yet</div>
          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
            Announce a sale with a popup and a code to copy, collect emails, or
            put a message across the top of your store.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {GROUPS.map((status) => {
            const rows = list.filter((a) => statusOf(a) === status);
            if (!rows.length) return null;
            return (
              <div key={status} className="space-y-1.5">
                <div className="text-xs font-medium text-muted-foreground">
                  {STATUS_LABEL[status]} ({rows.length})
                </div>
                <div className="divide-y rounded-lg border">
                  {rows.map((a) => (
                    <AnnouncementRow
                      key={a.id}
                      announcement={a}
                      result={results?.find((r) => r.id === a.id)}
                      onOpen={() => openOne(a.id)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function NewAnnouncementMenu({
  onPick,
}: {
  onPick: (kind: AnnouncementKind) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" className="w-full">
          <Plus />
          New announcement
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        {KINDS.map((kind) => (
          <DropdownMenuItem
            key={kind}
            onSelect={() => onPick(kind)}
            className="flex-col items-start gap-0.5 py-2"
          >
            <span className="text-sm font-medium">{KIND_LABEL[kind]}</span>
            <span className="text-xs text-muted-foreground">
              {KIND_HINT[kind]}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AnnouncementRow({
  announcement: a,
  result,
  onOpen,
}: {
  announcement: Announcement;
  result?: AnnouncementResult;
  onOpen: () => void;
}) {
  const problems = problemsOf(a);
  const results = resultsLabel(a, result);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted/50"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{nameOf(a)}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {KIND_LABEL[a.kind]} · {datesLabel(a)}
        </span>
        {problems.length ? (
          <span className="block truncate text-xs text-amber-700 dark:text-amber-400">
            Won’t show yet: {problems[0].split(":")[0].toLowerCase()}
          </span>
        ) : results ? (
          <span className="block truncate text-xs text-muted-foreground">
            {results}
          </span>
        ) : null}
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </button>
  );
}

function AnnouncementForm({
  announcement: a,
  result,
  onBack,
  onChange,
  onDuplicate,
  onDelete,
}: {
  announcement: Announcement;
  result?: AnnouncementResult;
  onBack: () => void;
  onChange: (patch: Partial<Announcement>, debounceMs?: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const problems = problemsOf(a);
  const results = resultsLabel(a, result);
  const popup = a.kind !== "bar";

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-3.5" />
          Announcements
        </button>
        <div>
          <div className="text-xs text-muted-foreground">
            {KIND_LABEL[a.kind]} · {STATUS_LABEL[statusOf(a)]}
          </div>
          <div className="truncate text-sm font-semibold">{nameOf(a)}</div>
          {results ? (
            <div className="mt-0.5 text-xs text-muted-foreground">{results}</div>
          ) : null}
        </div>
      </div>

      <LabeledSwitch
        label="On"
        description="Off keeps it saved without showing it."
        checked={a.enabled}
        onCheckedChange={(v) => onChange({ enabled: v }, 0)}
      />

      {problems.length ? (
        <ul className="space-y-1 text-xs text-amber-700 dark:text-amber-400">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : null}

      {a.kind === "bar" ? (
        <BarFields announcement={a} onChange={onChange} />
      ) : (
        <PopupFields announcement={a} onChange={onChange} />
      )}

      <DateFields announcement={a} onChange={onChange} />

      {popup ? <PageFields announcement={a} onChange={onChange} /> : null}

      <div className="flex items-center justify-between border-t pt-4">
        <Button type="button" variant="outline" size="sm" onClick={onDuplicate}>
          Duplicate
        </Button>
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="text-xs font-medium text-muted-foreground transition-colors hover:text-destructive"
        >
          Delete announcement
        </button>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{nameOf(a)}”?</AlertDialogTitle>
            <AlertDialogDescription>
              It comes off your store when you next publish, and its results
              go with it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

type FieldsProps = {
  announcement: Announcement;
  onChange: (patch: Partial<Announcement>, debounceMs?: number) => void;
};

function BarFields({ announcement: a, onChange }: FieldsProps) {
  return (
    <Panel title="Message">
      <LabeledInput
        label="Message"
        value={a.message ?? ""}
        placeholder="e.g. Free delivery in Lagos this weekend"
        onChange={(v) => onChange({ message: v })}
      />
      <LinkFields
        announcement={a}
        onChange={onChange}
        labelText="Link text (optional)"
        labelPlaceholder="e.g. Shop now"
      />
      <p className="text-[12px] text-muted-foreground">
        While it runs, it takes the place of the bar set in Header.
      </p>
    </Panel>
  );
}

function PopupFields({ announcement: a, onChange }: FieldsProps) {
  const emails = a.kind === "emails";
  return (
    <Panel title="Popup">
      <LabeledInput
        label="Title"
        value={a.title ?? ""}
        placeholder={emails ? "e.g. Join our list" : "e.g. Black Friday: 20% off sofas"}
        onChange={(v) => onChange({ title: v })}
      />
      <div className="space-y-1">
        <div className="text-xs font-medium">Message</div>
        <Textarea
          value={a.message ?? ""}
          rows={3}
          maxLength={400}
          placeholder={
            emails
              ? "e.g. New arrivals and offers, straight to your inbox."
              : "e.g. This weekend only, on every sofa in store."
          }
          onChange={(e) => onChange({ message: e.target.value })}
        />
      </div>
      <ImageField announcement={a} onChange={onChange} />
      {emails ? (
        <LabeledInput
          label="Button text"
          value={a.button?.label ?? ""}
          placeholder="Subscribe"
          onChange={(v) => onChange({ button: { label: v, href: "" } })}
        />
      ) : (
        <>
          <LinkFields
            announcement={a}
            onChange={onChange}
            labelText="Button text (optional)"
            labelPlaceholder="e.g. Shop the sale"
          />
          <CodeField announcement={a} onChange={onChange} />
        </>
      )}
    </Panel>
  );
}

function LinkFields({
  announcement: a,
  onChange,
  labelText,
  labelPlaceholder,
}: FieldsProps & { labelText: string; labelPlaceholder: string }) {
  const authAxios = useAxiosAuth();
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { categories } = useCategories(session, authAxios, activeStoreId);
  const all = (categories ?? []) as Category[];
  const label = a.button?.label ?? "";
  const href = a.button?.href ?? "";

  const set = (next: { label: string; href: string }) =>
    onChange({
      button: next.label.trim() || next.href.trim() ? next : undefined,
    });

  return (
    <div className="space-y-3">
      <LabeledInput
        label={labelText}
        value={label}
        placeholder={labelPlaceholder}
        onChange={(v) => set({ label: v, href })}
      />
      <div className="space-y-1">
        <div className="text-xs font-medium">Goes to</div>
        <div className="flex gap-2">
          <Input
            value={href}
            placeholder="/collections/sale"
            onChange={(e) => set({ label, href: e.target.value })}
          />
          {all.length ? (
            <Select
              value=""
              onValueChange={(id) => {
                const c = all.find((x) => x.id === id);
                if (c) set({ label, href: collectionHref(c, all) });
              }}
            >
              <SelectTrigger className="w-40 shrink-0">
                <SelectValue placeholder="A collection" />
              </SelectTrigger>
              <SelectContent>
                {all.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function CodeField({ announcement: a, onChange }: FieldsProps) {
  const authAxios = useAxiosAuth();
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { data: codes } = useGetDiscountCodes(
    { storeId: activeStoreId, status: "active" },
    session,
    authAxios,
  );
  const options = codes ?? [];
  // A code switched off since keeps showing here, so the choice isn't lost.
  const current = a.discountCode;
  const missing = current && !options.some((c) => c.id === current.id);

  return (
    <div className="space-y-1">
      <div className="text-xs font-medium">Discount code (optional)</div>
      <Select
        value={current?.id ?? "none"}
        onValueChange={(id) => {
          if (id === "none") return onChange({ discountCode: undefined }, 0);
          const code = options.find((c) => c.id === id);
          if (!code) return;
          onChange(
            {
              discountCode: { id: code.id, code: code.code },
              // The offer ends with its code, unless it has its own end.
              ...(!a.endsAt && code.endsAt ? { endsAt: code.endsAt } : {}),
            },
            0,
          );
        }}
      >
        <SelectTrigger>
          <SelectValue placeholder="No code" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">No code</SelectItem>
          {missing ? (
            <SelectItem value={current.id}>{current.code} (off)</SelectItem>
          ) : null}
          {options.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.code}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="text-[12px] text-muted-foreground">
        {options.length
          ? "Shown with a Copy button. Codes are made in Marketing › Discounts."
          : "No active codes. Make one in Marketing › Discounts."}
      </div>
    </div>
  );
}

function ImageField({ announcement: a, onChange }: FieldsProps) {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [libraryOpen, setLibraryOpen] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const alt = a.title?.trim() || "Announcement";

  return (
    <div className="space-y-2">
      <div className="text-xs font-medium">Image (optional)</div>
      {a.image?.src ? (
        <div className="h-32 w-full overflow-hidden rounded-lg border bg-muted">
          <AppImage
            width={480}
            height={128}
            src={a.image.src}
            alt={a.image.alt || alt}
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={isUploading}
          onClick={() => setUploadOpen(true)}
        >
          Upload image
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isUploading}
          onClick={() => setLibraryOpen(true)}
        >
          Choose from library
        </Button>
        {a.image?.src ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => onChange({ image: undefined }, 0)}
          >
            Remove
          </Button>
        ) : null}
      </div>

      <MediaLibrary
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={(items: MediaItem[]) => {
          const url = items[0]?.url;
          if (url) onChange({ image: { src: url, alt } }, 0);
          setLibraryOpen(false);
        }}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />

      <UploadImageModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        isSubmitting={isUploading}
        defaultFileName="announcement.jpg"
        title="Upload image"
        description="An image for this popup. Wide images work best."
        onUpload={async ({ file, fileName, mimeType }) => {
          setIsUploading(true);
          try {
            const uniqueName = `${Date.now()}-${fileName}`;
            const presignRes = await axios.post<{
              uploads: Array<{ key: string; uploadUrl: string; url: string }>;
            }>("/api/uploads/media-presign", {
              storeId: activeStoreId,
              folder: "announcements",
              files: [{ fileName: uniqueName, mimeType }],
            });
            const first = presignRes.data.uploads?.[0];
            if (!first) throw new Error("No presigned upload returned");

            const putRes = await fetch(first.uploadUrl, {
              method: "PUT",
              body: file,
              headers: { "Content-Type": mimeType || "application/octet-stream" },
            });
            if (!putRes.ok) {
              const t = await putRes.text().catch(() => "");
              throw new Error(`S3 upload failed (${putRes.status}) ${t}`);
            }

            const { data: finalized } = await axios.post("/api/uploads/finalize", {
              storeId: activeStoreId,
              key: first.key,
              url: first.url,
              fileName: uniqueName,
              mimeType,
              folder: "announcements",
              tag: "announcement-image",
              altText: alt,
            });
            onChange({ image: { src: (finalized?.url ?? first.url) as string, alt } }, 0);
            setUploadOpen(false);
          } finally {
            setIsUploading(false);
          }
        }}
      />
    </div>
  );
}

function DateFields({ announcement: a, onChange }: FieldsProps) {
  return (
    <Panel title="Dates">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <div className="text-xs font-medium">Starts</div>
          <Input
            type="date"
            value={toDateInput(a.startsAt)}
            onChange={(e) => onChange({ startsAt: startOfDayIso(e.target.value) }, 0)}
          />
        </div>
        <div className="space-y-1">
          <div className="text-xs font-medium">Ends</div>
          <Input
            type="date"
            value={toDateInput(a.endsAt)}
            onChange={(e) => onChange({ endsAt: endOfDayIso(e.target.value) }, 0)}
          />
        </div>
      </div>
      <p className="text-[12px] text-muted-foreground">
        Whole days, in your time. Leave Starts empty to begin when you publish,
        and Ends empty to keep it running.
      </p>
    </Panel>
  );
}

const PAGE_OPTIONS: { value: AnnouncementPages; label: string }[] = [
  { value: "all", label: "Whole site" },
  { value: "home", label: "Home page" },
  { value: "collections", label: "Collections" },
];

function PageFields({ announcement: a, onChange }: FieldsProps) {
  const authAxios = useAxiosAuth();
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { categories } = useCategories(session, authAxios, activeStoreId);
  const all = (categories ?? []) as Category[];
  const chosen = new Set(a.collections ?? []);
  const pages = a.pages ?? "all";

  return (
    <Panel title="Where it shows">
      <LabeledChoice
        label="Pages"
        value={pages}
        options={PAGE_OPTIONS}
        onChange={(v) => onChange({ pages: v }, 0)}
      />
      {pages === "collections" ? (
        <div className="max-h-56 space-y-1 overflow-auto rounded-lg border p-2">
          {all.length ? (
            all.map((c) => (
              <label
                key={c.id}
                className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-muted/50"
              >
                <Checkbox
                  checked={chosen.has(c.slug)}
                  onCheckedChange={(v) => {
                    const next = new Set(chosen);
                    if (v === true) next.add(c.slug);
                    else next.delete(c.slug);
                    onChange({ collections: [...next] }, 0);
                  }}
                />
                {c.name}
              </label>
            ))
          ) : (
            <div className="p-2 text-xs text-muted-foreground">
              No collections yet.
            </div>
          )}
        </div>
      ) : null}
      <p className={cn("text-[12px] text-muted-foreground")}>
        Never on checkout, cart, payment or account pages. On phones it shows
        as a card at the bottom of the screen.
      </p>
    </Panel>
  );
}

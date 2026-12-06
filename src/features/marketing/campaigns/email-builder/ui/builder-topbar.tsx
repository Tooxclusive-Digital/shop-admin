"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Loader2,
  Monitor,
  Send,
  Smartphone,
} from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { cn } from "@/lib/utils";
import {
  useSendTestCampaign,
  useUpdateCampaign,
} from "../../hooks/use-campaigns";
import { UNTITLED_SUBJECT } from "../content";
import type { SaveState } from "../use-email-builder";
import { Segmented } from "./fields";

export type BuilderView = "edit" | "preview";

export function BuilderTopBar({
  campaignId,
  title,
  saveState,
  onRetrySave,
  flush,
  mobile,
  onMobileChange,
  view,
  onViewChange,
}: {
  campaignId: string;
  title: string;
  saveState: SaveState;
  onRetrySave: () => void;
  flush: () => Promise<boolean>;
  mobile: boolean;
  onMobileChange: (mobile: boolean) => void;
  view: BuilderView;
  onViewChange: (view: BuilderView) => void;
}) {
  const router = useRouter();

  const done = async () => {
    if (await flush()) router.push(`/marketing/campaigns/${campaignId}`);
  };

  return (
    <div className="flex items-center gap-3 border-b bg-card px-3 py-2.5">
      <Button
        variant="ghost"
        className="size-9 shrink-0 p-0"
        onClick={done}
        aria-label="Back to the campaign"
      >
        <ArrowLeft className="size-4" />
      </Button>

      <div className="min-w-0 flex-1 md:flex-none md:basis-72">
        <SubjectTitle campaignId={campaignId} subject={title} />
        <SaveStatus state={saveState} onRetry={onRetrySave} />
      </div>

      <div className="hidden flex-1 items-center justify-center gap-3 md:flex">
        <div className="w-44">
          <Segmented
            ariaLabel="View"
            value={view}
            onChange={onViewChange}
            options={[
              { value: "edit", label: "Edit" },
              { value: "preview", label: "Preview" },
            ]}
          />
        </div>
        <div className="flex gap-0.5">
          <WidthButton
            active={!mobile}
            label="Desktop width"
            onClick={() => onMobileChange(false)}
          >
            <Monitor className="size-4" />
          </WidthButton>
          <WidthButton
            active={mobile}
            label="Phone width"
            onClick={() => onMobileChange(true)}
          >
            <Smartphone className="size-4" />
          </WidthButton>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <SendTest campaignId={campaignId} flush={flush} />
        <Button size="sm" onClick={done}>
          Done
        </Button>
      </div>
    </div>
  );
}

/**
 * The subject, editable where it's shown: saved when the box loses focus
 * or on Enter; Escape puts it back.
 */
function SubjectTitle({
  campaignId,
  subject,
}: {
  campaignId: string;
  subject: string;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const update = useUpdateCampaign(session, axios);
  const cancelled = useRef(false);

  const shown = subject === UNTITLED_SUBJECT ? "" : subject;
  const [value, setValue] = useState(shown);
  // Follow the saved subject when it changes.
  const [seen, setSeen] = useState(shown);
  if (seen !== shown) {
    setSeen(shown);
    setValue(shown);
  }

  const commit = async () => {
    if (cancelled.current) {
      cancelled.current = false;
      setValue(shown);
      return;
    }
    const next = value.trim() || UNTITLED_SUBJECT;
    if (next === subject) return setValue(shown);
    try {
      await update.mutateAsync({ id: campaignId, subject: next });
    } catch (err) {
      toast.error(getApiErrorMessage(err) || "Couldn't save the subject");
      setValue(shown);
    }
  };

  return (
    <input
      aria-label="Subject"
      value={value}
      maxLength={150}
      placeholder="Add a subject line"
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          cancelled.current = true;
          e.currentTarget.blur();
        }
      }}
      title="Click to change the subject"
      className={cn(
        "-mx-1 block w-full truncate rounded-sm bg-transparent px-1 text-sm font-semibold outline-none",
        "placeholder:font-normal placeholder:text-muted-foreground",
        "hover:bg-muted focus:bg-background focus:ring-1 focus:ring-ring",
      )}
    />
  );
}

function WidthButton({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn("size-8 p-0", active && "bg-muted text-foreground")}
    >
      {children}
    </Button>
  );
}

function SaveStatus({
  state,
  onRetry,
}: {
  state: SaveState;
  onRetry: () => void;
}) {
  if (state === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1 text-xs text-destructive"
      >
        <AlertTriangle className="size-3" />
        Couldn&apos;t save. Try again
      </button>
    );
  }
  return (
    <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      {state === "saved" ? (
        <>
          <Check className="size-3" /> Saved
        </>
      ) : state === "saving" ? (
        <>
          <Loader2 className="size-3 animate-spin" /> Saving…
        </>
      ) : (
        "Unsaved changes"
      )}
    </p>
  );
}

/** Save, then send the email as it stands to one address. */
function SendTest({
  campaignId,
  flush,
}: {
  campaignId: string;
  flush: () => Promise<boolean>;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const sendTest = useSendTestCampaign(session, axios);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(session?.user?.email ?? "");

  const send = async () => {
    const to = email.trim();
    if (!to) return;
    if (!(await flush())) return;
    try {
      await sendTest.mutateAsync({ id: campaignId, toEmail: to });
      toast.success(`Test sent to ${to}`);
      setOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err) || "Couldn't send the test");
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next && !email) setEmail(session?.user?.email ?? "");
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <Button size="sm" variant="outline">
          <Send className="size-4" />
          <span className="hidden sm:inline">Send a test</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-3 p-3">
        <p className="text-sm font-medium">Send a test email</p>
        <Input
          type="email"
          value={email}
          autoFocus
          placeholder="you@example.com"
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void send();
            }
          }}
          className="h-9 text-sm"
        />
        <Button
          className="w-full"
          size="sm"
          onClick={send}
          disabled={!email.trim() || sendTest.isPending}
          isLoading={sendTest.isPending}
        >
          Send test
        </Button>
      </PopoverContent>
    </Popover>
  );
}

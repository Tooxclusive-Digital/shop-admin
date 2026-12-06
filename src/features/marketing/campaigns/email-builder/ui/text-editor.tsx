"use client";

import { useEffect, useState } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Link2,
  Undo2,
  Redo2,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { cn } from "@/lib/utils";
import { useLiveStoreUrl } from "@/features/online-store/customiser/hooks/use-live-store-url";
import { LinkInput, normalizeLink } from "./link-input";
import { TextColor, TextColorButton } from "./text-color";

type Props = {
  value: string;
  onChange: (html: string) => void;
  storeId: string | null | undefined;
  placeholder?: string;
  /** The email's own colours, offered first for text. */
  colors?: string[];
  /**
   * The block's background and text colour. The words are written on
   * the email's paper, not the admin's, so coloured text reads as it
   * will in the email, in light or dark mode.
   */
  paper?: { background: string; color: string };
};

const STYLES = [
  { id: "p", label: "Text" },
  { id: "h1", label: "Title" },
  { id: "h2", label: "Heading" },
  { id: "h3", label: "Subheading" },
] as const;

/**
 * Rich text for a text block: three heading sizes, bold, italic,
 * underline, colour, lists and links. Only what the email renderer keeps.
 */
export function EmailTextEditor({
  value,
  onChange,
  storeId,
  placeholder = "Write something…",
  colors = [],
  paper,
}: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    // The toolbar shows what is on at the cursor.
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        blockquote: false,
        codeBlock: false,
        code: false,
        horizontalRule: false,
        strike: false,
        link: { openOnClick: false, autolink: true, linkOnPaste: true },
      }),
      Placeholder.configure({ placeholder }),
      TextColor,
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class:
          "email-text email-text-editor min-h-[160px] px-3 py-3 text-sm focus:outline-none",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  // Another block selected: show its text.
  useEffect(() => {
    if (!editor) return;
    if ((value || "") !== editor.getHTML()) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) {
    return <div className="h-[200px] rounded-md border bg-muted/30" />;
  }

  return (
    <div className="rounded-md border bg-background">
      <Toolbar editor={editor} storeId={storeId} colors={colors} />
      <EditorContent
        editor={editor}
        className="rounded-b-md"
        style={
          paper
            ? { background: paper.background, color: paper.color }
            : undefined
        }
      />
    </div>
  );
}

function Toolbar({
  editor,
  storeId,
  colors,
}: {
  editor: Editor;
  storeId: string | null | undefined;
  colors: string[];
}) {
  const current = editor.isActive("heading", { level: 1 })
    ? "h1"
    : editor.isActive("heading", { level: 2 })
      ? "h2"
      : editor.isActive("heading", { level: 3 })
        ? "h3"
        : "p";

  const setStyle = (id: (typeof STYLES)[number]["id"]) => {
    const chain = editor.chain().focus();
    if (id === "p") chain.setParagraph().run();
    else chain.setHeading({ level: Number(id[1]) as 1 | 2 | 3 }).run();
  };

  const tool = (active: boolean) =>
    cn("h-7 w-7 p-0", active && "bg-muted text-foreground");

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b p-1.5">
      <select
        aria-label="Text style"
        value={current}
        onChange={(e) =>
          setStyle(e.target.value as (typeof STYLES)[number]["id"])
        }
        className="h-7 rounded-md border-0 bg-transparent px-1.5 text-xs hover:bg-muted focus:outline-none"
      >
        {STYLES.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
      <span className="mx-1 h-4 w-px bg-border" />
      <Button
        type="button"
        variant="ghost"
        className={tool(editor.isActive("bold"))}
        onClick={() => editor.chain().focus().toggleBold().run()}
        aria-label="Bold"
      >
        <Bold className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        className={tool(editor.isActive("italic"))}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        aria-label="Italic"
      >
        <Italic className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        className={tool(editor.isActive("underline"))}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        aria-label="Underline"
      >
        <Underline className="size-3.5" />
      </Button>
      <TextColorButton editor={editor} colors={colors} />
      <LinkButton editor={editor} storeId={storeId} />
      <span className="mx-1 h-4 w-px bg-border" />
      <Button
        type="button"
        variant="ghost"
        className={tool(editor.isActive("bulletList"))}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        aria-label="Bulleted list"
      >
        <List className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        className={tool(editor.isActive("orderedList"))}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        aria-label="Numbered list"
      >
        <ListOrdered className="size-3.5" />
      </Button>
      <span className="ml-auto flex">
        <Button
          type="button"
          variant="ghost"
          className={tool(false)}
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          aria-label="Undo"
        >
          <Undo2 className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          className={tool(false)}
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          aria-label="Redo"
        >
          <Redo2 className="size-3.5" />
        </Button>
      </span>
    </div>
  );
}

/** Add, change or remove the link on the selected words. */
function LinkButton({
  editor,
  storeId,
}: {
  editor: Editor;
  storeId: string | null | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [href, setHref] = useState("");
  const { url: storeUrl } = useLiveStoreUrl(storeId);

  const onOpenChange = (next: boolean) => {
    if (next) setHref((editor.getAttributes("link").href as string) ?? "");
    setOpen(next);
  };

  const apply = (raw = href) => {
    const next = normalizeLink(raw, storeUrl);
    const chain = editor.chain().focus().extendMarkRange("link");
    if (next) chain.setLink({ href: next }).run();
    else chain.unsetLink().run();
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className={cn(
            "h-7 w-7 p-0",
            editor.isActive("link") && "bg-muted text-foreground",
          )}
          aria-label="Link"
          disabled={editor.state.selection.empty && !editor.isActive("link")}
          title="Select words, then add a link"
        >
          <Link2 className="size-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 space-y-2 p-3">
        <LinkInput
          autoFocus
          value={href}
          onChange={setHref}
          storeId={storeId}
          onEnter={() => apply()}
        />
        <div className="flex justify-end gap-2">
          {editor.isActive("link") && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                editor
                  .chain()
                  .focus()
                  .extendMarkRange("link")
                  .unsetLink()
                  .run();
                setOpen(false);
              }}
            >
              Remove link
            </Button>
          )}
          <Button type="button" size="sm" onClick={() => apply()}>
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

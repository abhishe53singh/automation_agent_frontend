"use client";

import * as React from "react";
import { Check, ChevronDown, Pencil, Plus, Search, StickyNote, Trash2 } from "lucide-react";

import { cn } from "@/shared/lib/cn";
import { ErrorNotice } from "@/shared/ui/AsyncBoundary";
import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { Skeleton } from "@/shared/ui/Skeleton";
import { Textarea } from "@/shared/ui/Textarea";
import {
  useContactNotes,
  useCreateContactNote,
  useCreateNoteCategory,
  useDeleteContactNote,
  useNoteCategories,
  useUpdateContactNote,
} from "../hooks";
import { NOTE_CATEGORY_MAX, NOTE_MAX, type ContactNote, type NoteCategory } from "../schemas";

const DEFAULT_CATEGORY = "regular";

type BadgeVariant = "neutral" | "primary" | "success" | "warning" | "destructive" | "info";
const NAMED_VARIANTS: Record<string, BadgeVariant> = {
  important: "destructive",
  regular: "neutral",
  sales: "success",
};
const HASHED_VARIANTS: BadgeVariant[] = ["info", "warning", "primary"];

/** Stable colour per category name (the defaults have fixed ones). */
function categoryVariant(name: string): BadgeVariant {
  const key = name.toLowerCase();
  if (NAMED_VARIANTS[key]) return NAMED_VARIANTS[key];
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return HASHED_VARIANTS[Math.abs(hash) % HASHED_VARIANTS.length];
}

const STAMP = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function stamp(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : STAMP.format(d);
}

function CategoryChip({ category }: { category: NoteCategory }) {
  return (
    <Badge variant={categoryVariant(category.name)} className="max-w-full truncate text-[10px]">
      {category.name}
    </Badge>
  );
}

/* ---------------------------------------------------------------------------
 * Category picker: searchable list, opens upwards, "Add <name>" when nothing
 * matches exactly.
 * ------------------------------------------------------------------------- */

interface CategoryPickerProps {
  value: string | null;
  onChange: (id: string | null) => void;
  disabled?: boolean;
}

function CategoryPicker({ value, onChange, disabled }: CategoryPickerProps) {
  const categories = useNoteCategories();
  const create = useCreateNoteCategory();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const listId = React.useId();

  const all = categories.data ?? [];
  const selected = all.find((c) => c.id === value) ?? null;
  const q = query.trim();
  const matches = q ? all.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())) : all;
  const canAdd = q.length > 0 && !all.some((c) => c.name.toLowerCase() === q.toLowerCase());

  // Rows: "No category", the matches, then "Add …".
  type Row = { kind: "none" } | { kind: "cat"; cat: NoteCategory } | { kind: "add" };
  const rows: Row[] = [
    ...(q ? [] : [{ kind: "none" } as const]),
    ...matches.map((cat) => ({ kind: "cat", cat }) as const),
    ...(canAdd ? [{ kind: "add" } as const] : []),
  ];

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(0);
  };

  const choose = (row: Row) => {
    if (row.kind === "none") onChange(null);
    else if (row.kind === "cat") onChange(row.cat.id);
    else {
      create.mutate(q, { onSuccess: (cat) => onChange(cat.id) });
    }
    close();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, rows.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const row = rows[active];
      if (row) choose(row);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled || categories.isLoading}
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Note category"
        className="flex h-7 max-w-full items-center gap-1 rounded-md border border-input bg-background px-2 text-xs text-foreground hover:bg-accent disabled:opacity-50"
      >
        {selected ? <CategoryChip category={selected} /> : <span className="text-muted-foreground">No category</span>}
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </button>

      {open ? (
        <div className="absolute bottom-full left-0 z-50 mb-1 w-56 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md">
          <div className="relative mb-1">
            <Search className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              maxLength={NOTE_CATEGORY_MAX}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="Search or add…"
              role="combobox"
              aria-controls={listId}
              aria-expanded
              aria-activedescendant={rows[active] ? `${listId}-${active}` : undefined}
              className="h-8 w-full rounded-sm border border-input bg-background pl-7 pr-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
          <ul id={listId} role="listbox" className="max-h-48 overflow-y-auto">
            {rows.map((row, i) => {
              const isSel =
                (row.kind === "none" && value === null) || (row.kind === "cat" && row.cat.id === value);
              return (
                <li
                  key={row.kind === "cat" ? row.cat.id : row.kind}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={isSel}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(row)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-xs",
                    i === active && "bg-accent text-accent-foreground",
                  )}
                >
                  {row.kind === "none" ? (
                    <span className="text-muted-foreground">No category</span>
                  ) : row.kind === "cat" ? (
                    <CategoryChip category={row.cat} />
                  ) : (
                    <span className="flex min-w-0 items-center gap-1">
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        Add “<span className="font-medium">{q}</span>”
                      </span>
                    </span>
                  )}
                  {isSel ? <Check className="ml-auto h-3.5 w-3.5 shrink-0" /> : null}
                </li>
              );
            })}
            {rows.length === 0 ? <li className="px-2 py-1.5 text-xs text-muted-foreground">No categories</li> : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * One note: read mode (click the pencil to edit) and edit mode.
 * ------------------------------------------------------------------------- */

function NoteCard({ note, contactId }: { note: ContactNote; contactId: string }) {
  const update = useUpdateContactNote(contactId);
  const remove = useDeleteContactNote(contactId);
  const [editing, setEditing] = React.useState(false);
  const [body, setBody] = React.useState(note.body);
  const [categoryId, setCategoryId] = React.useState<string | null>(note.category?.id ?? null);
  const [confirming, setConfirming] = React.useState(false);

  const startEdit = () => {
    setBody(note.body);
    setCategoryId(note.category?.id ?? null);
    setEditing(true);
  };

  const trimmed = body.trim();
  const dirty = trimmed !== note.body || categoryId !== (note.category?.id ?? null);

  const save = () => {
    if (!trimmed) return;
    if (!dirty) {
      setEditing(false);
      return;
    }
    update.mutate(
      { id: note.id, body: trimmed, category_id: categoryId },
      { onSuccess: () => setEditing(false) },
    );
  };

  return (
    <li className="group rounded-md border border-border bg-muted/40 p-2.5">
      {editing ? (
        <div className="space-y-2">
          <CategoryPicker value={categoryId} onChange={setCategoryId} disabled={update.isPending} />
          <Textarea
            autoFocus
            rows={2}
            maxRows={8}
            value={body}
            maxLength={NOTE_MAX}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                save();
              } else if (e.key === "Escape") {
                setEditing(false);
              }
            }}
            aria-label="Edit note"
            className="text-sm"
          />
          <div className="flex justify-end gap-1.5">
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)} disabled={update.isPending}>
              Cancel
            </Button>
            <Button size="sm" onClick={save} disabled={!trimmed || update.isPending}>
              {update.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">{note.category ? <CategoryChip category={note.category} /> : null}</div>
            <div className="-mr-1 -mt-1 flex shrink-0 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
              <button
                type="button"
                onClick={startEdit}
                aria-label="Edit note"
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setConfirming(true)}
                aria-label="Delete note"
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <p
            className="mt-1 cursor-text whitespace-pre-wrap break-words text-sm text-foreground"
            onDoubleClick={startEdit}
          >
            {note.body}
          </p>
          <div className="mt-1.5 text-right text-[10px] text-muted-foreground">
            <time dateTime={note.created_at}>{stamp(note.created_at)}</time>
            {note.edited_at ? <span title={`Edited ${stamp(note.edited_at)}`}> · edited</span> : null}
          </div>
        </>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this note?"
        description="The note is removed for good."
        loading={remove.isPending}
        onConfirm={() => remove.mutate(note.id, { onSuccess: () => setConfirming(false) })}
      />
    </li>
  );
}

/* ---------------------------------------------------------------------------
 * Panel: scrollable list with the composer pinned to the bottom.
 * ------------------------------------------------------------------------- */

export function ContactNotes({ contactId }: { contactId: string }) {
  const notes = useContactNotes(contactId);
  const categories = useNoteCategories();
  const create = useCreateContactNote(contactId);
  const [body, setBody] = React.useState("");
  const [categoryId, setCategoryId] = React.useState<string | null | undefined>(undefined);
  const bottomRef = React.useRef<HTMLDivElement>(null);

  // Until the user picks one, new notes default to "Regular".
  const fallback = categories.data?.find((c) => c.name.toLowerCase() === DEFAULT_CATEGORY)?.id ?? null;
  const effectiveCategory = categoryId === undefined ? fallback : categoryId;

  const items = notes.data ?? [];
  const count = items.length;
  const lastId = items.at(-1)?.id;
  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [lastId]);

  const trimmed = body.trim();
  const add = () => {
    if (!trimmed || create.isPending) return;
    create.mutate({ body: trimmed, category_id: effectiveCategory }, { onSuccess: () => setBody("") });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between pb-2">
        <h3 className="text-sm font-medium text-foreground">Notes</h3>
        {count > 0 ? <span className="text-xs text-muted-foreground">{count}</span> : null}
      </div>

      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        {notes.error ? (
          <ErrorNotice error={notes.error} onRetry={() => void notes.refetch()} />
        ) : notes.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-16 rounded-md" />
            <Skeleton className="h-16 rounded-md" />
          </div>
        ) : count === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 py-6 text-center">
            <StickyNote className="h-6 w-6 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">No notes yet. Add one below.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((n) => (
              <NoteCard key={n.id} note={n} contactId={contactId} />
            ))}
          </ul>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="mt-2 space-y-1.5 border-t border-border pt-2">
        <CategoryPicker value={effectiveCategory} onChange={setCategoryId} disabled={create.isPending} />
        <div className="flex items-end gap-1.5">
          <Textarea
            rows={1}
            maxRows={6}
            value={body}
            maxLength={NOTE_MAX}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                add();
              }
            }}
            placeholder="Add a note…"
            aria-label="New note"
            disabled={create.isPending}
          />
          <Button size="icon" onClick={add} disabled={!trimmed || create.isPending} aria-label="Add note">
            <Plus />
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground">
          Enter to add · Shift+Enter for a new line
          {body.length > NOTE_MAX - 200 ? ` · ${NOTE_MAX - body.length} left` : ""}
        </p>
      </div>
    </div>
  );
}

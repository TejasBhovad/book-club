import { formatTimestamp, updateNoteInput, validationFailure, type NoteResponse } from "@bookclub/shared";
import { useEffect, useRef, useState } from "react";
import { useMedia } from "./media";

export function NoteCard({
  note,
  fresh,
  flash,
  onSave,
  onDelete,
}: {
  note: NoteResponse;
  fresh: boolean;
  /** Timestamp of the last time a timeline marker pointed at this note. */
  flash: number | null;
  onSave: (noteId: string, body?: string, timestampSec?: number | null) => Promise<void>;
  onDelete: (note: NoteResponse) => Promise<void>;
}) {
  const { time, seek } = useMedia();
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.body);
  const [error, setError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!flash || !card) return;
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    card.classList.remove("is-flash");
    void card.offsetWidth;
    card.classList.add("is-flash");
  }, [flash]);
  const underPlayhead = note.timestampSec != null && Math.abs(note.timestampSec - time) <= 2;

  useEffect(() => {
    if (!menu) return;
    menuRef.current?.querySelector<HTMLElement>("[role='menuitem']")?.focus();
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenu(false);
    };
    const onKey = (event: KeyboardEvent) => {
      const items = [...(menuRef.current?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])];
      const index = items.indexOf(document.activeElement as HTMLElement);
      if (event.key === "Escape") {
        event.preventDefault();
        setMenu(false);
        menuRef.current?.querySelector<HTMLElement>("[aria-haspopup='menu']")?.focus();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        items[(index + step + items.length) % items.length]?.focus();
      }
    };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  async function save() {
    const parsed = updateNoteInput.safeParse({ body: draft });
    if (!parsed.success) {
      setError(validationFailure(parsed.error).message);
      return;
    }
    await onSave(note.id, parsed.data.body);
    setEditing(false);
    setError(null);
  }

  return (
    <article
      ref={cardRef}
      className={`note-card group rounded-note border px-4 py-3.5 ${fresh ? "animate-note-in" : ""}`}
      style={
        underPlayhead
          ? {
              background: "color-mix(in srgb, var(--book) 7%, transparent)",
              borderColor: "color-mix(in srgb, var(--book) 35%, transparent)",
            }
          : { borderColor: "var(--hairline)", background: "var(--surface)" }
      }
    >
      <div className="flex items-center justify-between gap-2">
        {note.timestampSec == null ? (
          <button
            type="button"
            className="note-time is-unpinned"
            title="Pin this note to where the video is now"
            onClick={() => void onSave(note.id, undefined, Math.floor(time))}
          >
            <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M6 1.5v9M1.5 6h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            Pin to {formatTimestamp(time)}
          </button>
        ) : (
          <button
            type="button"
            className="note-time"
            aria-label={`Play from ${formatTimestamp(note.timestampSec)}`}
            onClick={() => seek(note.timestampSec ?? 0, { play: true })}
          >
            <svg width="8" height="9" viewBox="0 0 8 9" aria-hidden="true">
              <path d="M1 1.2v6.6a.5.5 0 0 0 .76.43l5.3-3.3a.5.5 0 0 0 0-.86L1.76.77A.5.5 0 0 0 1 1.2Z" fill="currentColor" />
            </svg>
            {formatTimestamp(note.timestampSec)}
          </button>
        )}
        <div className="flex items-center gap-1">
          <time className="text-[12px] text-muted-ink" dateTime={note.createdAt} title={new Date(note.createdAt).toLocaleString()}>
            {relativeTime(note.createdAt)}
          </time>
          <div className="relative" ref={menuRef}>
            <button type="button" className="btn btn-ghost !h-9 !w-9" aria-label="Note actions" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((open) => !open)}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="3.5" cy="8" r="1.3" fill="currentColor" />
                <circle cx="8" cy="8" r="1.3" fill="currentColor" />
                <circle cx="12.5" cy="8" r="1.3" fill="currentColor" />
              </svg>
            </button>
            {menu ? (
              <div role="menu" className="menu-pop absolute right-0 z-20 mt-1 w-48 rounded-[12px] border border-hairline bg-surface p-1 shadow-paper">
                <MenuItem label="Edit" onClick={() => { setEditing(true); setDraft(note.body); setMenu(false); }} />
                <MenuItem
                  label={note.timestampSec == null ? `Pin to ${formatTimestamp(time)}` : "Unpin"}
                  onClick={() => {
                    setMenu(false);
                    void onSave(note.id, undefined, note.timestampSec == null ? Math.floor(time) : null);
                  }}
                />
                <MenuItem label="Delete" danger onClick={() => { setMenu(false); void onDelete(note); }} />
              </div>
            ) : null}
          </div>
        </div>
      </div>
      {editing ? (
        <form
          className="mt-3"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label className="sr-only" htmlFor={`edit-${note.id}`}>
            Edit note
          </label>
          <textarea
            id={`edit-${note.id}`}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `edit-error-${note.id}` : undefined}
            value={draft}
            autoFocus
            className="composer-field min-h-24 w-full rounded-field border border-hairline bg-field px-3.5 py-3 text-[15px] leading-[1.55] text-ink outline-none"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setEditing(false);
                setDraft(note.body);
              }
            }}
          />
          {error ? (
            <p id={`edit-error-${note.id}`} role="alert" className="mt-2 text-[13px] text-danger">
              {error}
            </p>
          ) : null}
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => { setEditing(false); setDraft(note.body); }}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-2.5 line-clamp-8 text-[15px] leading-[1.6] whitespace-pre-wrap text-ink">{note.body}</p>
      )}
    </article>
  );
}

function MenuItem({ label, onClick, danger = false }: { label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      className={`block h-10 w-full rounded-[8px] px-3 text-left text-[14px] hover:bg-raised ${danger ? "text-danger" : "text-ink"}`}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function relativeTime(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (Math.abs(minutes) < 1) return "just now";
  if (Math.abs(minutes) < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

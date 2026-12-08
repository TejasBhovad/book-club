import { charLength, createNoteInput, formatTimestamp, NOTE_MAX, validationFailure } from "@bookclub/shared";
import { useEffect, useRef, useState } from "react";
import { isTypingTarget } from "@/lib/keys";
import { useMedia } from "./media";

export function NoteComposer({
  bookId,
  pending,
  error,
  onSubmit,
}: {
  bookId: string;
  pending: boolean;
  error: string | null;
  onSubmit: (body: string, timestampSec: number | null) => Promise<void>;
}) {
  const { time, hasPlayed } = useMedia();
  const storageKey = `bookclub-draft:${bookId}`;
  const [body, setBody] = useState(() => localStorage.getItem(storageKey) ?? "");
  /** null = automatic: pinned once the video has been played. */
  const [pinChoice, setPinChoice] = useState<boolean | null>(null);
  /** Time captured when the reader starts typing, so a playing video doesn't drag the pin along. */
  const [anchor, setAnchor] = useState<number | null>(null);
  const [restored, setRestored] = useState(() => Boolean(localStorage.getItem(storageKey)));
  const [localError, setLocalError] = useState<string | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const message = localError ?? error;

  const pinned = pinChoice ?? hasPlayed;
  const pinTime = anchor ?? time;
  const drifted = anchor != null && Math.abs(time - anchor) >= 1;

  useEffect(() => {
    if (body) localStorage.setItem(storageKey, body);
    else localStorage.removeItem(storageKey);
  }, [body, storageKey]);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 88), 260)}px`;
  }, [body]);

  // N focuses the note box, P toggles the pin (ignored while typing).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return;
      if (event.key === "n" || event.key === "N") {
        event.preventDefault();
        area.current?.focus();
      } else if (event.key === "p" || event.key === "P") {
        event.preventDefault();
        setPinChoice(!pinned);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pinned]);

  const count = charLength(body);
  const trimmedEmpty = body.trim().length === 0;
  const over = count > NOTE_MAX;
  const countClass = over ? "text-danger" : count >= 1800 ? "text-warning" : "text-muted-ink";
  const blocked = trimmedEmpty || over;

  async function submit() {
    const parsed = createNoteInput.safeParse({ body, timestampSec: pinned ? Math.floor(pinTime) : null });
    if (!parsed.success) {
      setLocalError(validationFailure(parsed.error).message);
      shake(field.current);
      return;
    }
    setLocalError(null);
    try {
      await onSubmit(parsed.data.body, parsed.data.timestampSec);
      setBody("");
      setAnchor(null);
      setRestored(false);
      localStorage.removeItem(storageKey);
    } catch {
      shake(field.current);
    }
  }

  return (
    <form
      className="border-b border-hairline px-5 py-5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <label htmlFor={`note-${bookId}`} className="sr-only">
        Note
      </label>
      <div className={`t-input-wrap ${message ? "is-error" : ""}`}>
        <div
          ref={field}
          className={`t-input composer-field overflow-hidden rounded-field border bg-field ${message ? "is-error" : "border-hairline"}`}
          style={message ? { borderColor: "var(--danger)" } : undefined}
        >
          <textarea
            ref={area}
            id={`note-${bookId}`}
            value={body}
            rows={3}
            aria-invalid={message ? true : undefined}
            aria-describedby={message ? `note-error-${bookId} note-help-${bookId}` : `note-help-${bookId}`}
            placeholder="What stood out?"
            className="block w-full resize-none bg-transparent px-4 pt-3.5 pb-3 text-[15px] leading-[1.55] text-ink outline-none placeholder:text-muted-ink"
            onChange={(event) => {
              const next = event.target.value;
              if (!body && next) setAnchor(time);
              if (!next) setAnchor(null);
              setBody(next);
              if (localError) setLocalError(null);
            }}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault();
                void submit();
              }
            }}
          />
          <div className="flex items-center justify-between gap-3 border-t border-hairline/70 px-3 py-2">
            <PinSwitch
              pinned={pinned}
              time={pinTime}
              onToggle={() => {
                const next = !pinned;
                setPinChoice(next);
                if (next && anchor == null && body) setAnchor(time);
              }}
            />
            {pinned && drifted ? (
              <button
                type="button"
                className="h-8 rounded-full px-2.5 font-mono text-[12px] text-muted-ink tabular transition-colors hover:bg-raised hover:text-ink"
                onClick={() => setAnchor(time)}
                title="Move the pin to where the video is now"
              >
                Use {formatTimestamp(time)}
              </button>
            ) : null}
            <span className={`ml-auto font-mono text-[12px] tabular ${countClass}`} aria-live="polite">
              {count.toLocaleString()} / {NOTE_MAX.toLocaleString()}
            </span>
          </div>
        </div>
        <p id={`note-error-${bookId}`} className="t-error-msg flex items-center gap-3" role={message ? "alert" : undefined}>
          <span className="min-w-0 flex-1">{message}</span>
          {error && !localError ? (
            <button type="submit" className="shrink-0 font-medium underline underline-offset-2">
              Retry
            </button>
          ) : null}
        </p>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <p id={`note-help-${bookId}`} className="min-w-0 flex-1 text-[12px] leading-snug text-muted-ink">
          {restored
            ? "Draft restored from last time."
            : over
              ? `${(count - NOTE_MAX).toLocaleString()} characters over the limit.`
              : pinned
                ? "Clicking the pinned time later jumps the video back here."
                : (
                  <>
                    <kbd className="kbd">⌘</kbd>
                    <kbd className="kbd">↵</kbd> to save · <kbd className="kbd">P</kbd> to pin
                  </>
                )}
        </p>
        <button type="submit" className="btn btn-primary shrink-0" disabled={pending || blocked} aria-busy={pending}>
          {pending ? (
            <>
              <span className="btn-spinner" aria-hidden="true" />
              Saving…
            </>
          ) : pinned ? (
            <>
              Save at <span className="font-mono tabular">{formatTimestamp(pinTime)}</span>
            </>
          ) : (
            "Save note"
          )}
        </button>
      </div>
    </form>
  );
}

function PinSwitch({ pinned, time, onToggle }: { pinned: boolean; time: number; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={pinned}
      aria-label={pinned ? `Pinned to ${formatTimestamp(time)}. Turn off to save without a time.` : "Pin this note to the current video time"}
      className="pin-switch group inline-flex h-8 items-center gap-2 rounded-full pr-1 pl-2.5 text-[13px] font-medium"
      data-on={pinned}
      onClick={onToggle}
    >
      <PinIcon />
      <span className="pin-switch-label">
        {pinned ? (
          <>
            Pinned to <span className="font-mono tabular">{formatTimestamp(time)}</span>
          </>
        ) : (
          "Pin to video"
        )}
      </span>
      <span className="pin-switch-track" aria-hidden="true">
        <span className="pin-switch-knob" />
      </span>
    </button>
  );
}

function PinIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="pin-icon">
      <path d="M10.2 1.8 14.2 5.8l-2.1.7-2.6 2.6.3 3.1-1.1 1.1-2.4-2.4L3 14.2 1.8 13l3.3-3.3-2.4-2.4 1.1-1.1 3.1.3 2.6-2.6.7-2.1Z" fill="currentColor" />
    </svg>
  );
}

function shake(el: HTMLDivElement | null) {
  if (!el) return;
  el.classList.remove("is-shaking");
  void el.offsetWidth;
  el.classList.add("is-shaking");
}

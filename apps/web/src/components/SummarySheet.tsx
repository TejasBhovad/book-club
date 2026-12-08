import { CITED_TIME, TIME_IN_CITE, clubQuestion, formatTimestamp, partialBullets, type SummaryEvent } from "@bookclub/shared";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ApiClientError, streamSummary } from "@/lib/api";
import { InkStar, RestingArt, ShelfGapArt, SummaryLoaderArt, EmptyNotesArt } from "./Art";
import { useMedia } from "./media";
import { ThinkingLine } from "./ThinkingLine";
import { useToast } from "./Toasts";

type Status = Extract<SummaryEvent, { event: "status" }>["data"];
type Done = Extract<SummaryEvent, { event: "done" }>["data"];
type Phase = "idle" | "waiting" | "streaming" | "done" | "stopped" | "error";

export function SummarySheet({
  bookId,
  noteCount,
  open,
  onClose,
}: {
  bookId: string;
  noteCount: number;
  open: boolean;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const [run, setRun] = useState({ id: 0, fresh: false });

  // Focus management + Escape to close.
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !sheetRef.current) return;
      // Focus trap: Tab and Shift+Tab cycle through the sheet's own controls.
      const focusable = [...sheetRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])")];
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!sheetRef.current.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open, onClose]);

  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        className="summary-scrim fixed inset-0 z-40 border-0 bg-[var(--scrim)]"
        data-open={open}
        aria-label="Close summary"
        hidden={!open}
        onClick={onClose}
      />
      <aside
        ref={sheetRef}
        inert={!open}
        role="dialog"
        aria-modal={open}
        aria-labelledby="summary-title"
        aria-hidden={!open}
        data-open={open}
        className="summary-sheet fixed inset-x-0 bottom-0 z-50 flex h-[85svh] flex-col rounded-t-[18px] bg-surface shadow-sheet sm:inset-y-0 sm:right-0 sm:left-auto sm:h-auto sm:w-[480px] sm:rounded-none"
      >
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-hairline sm:hidden" aria-hidden="true" />
        <header className="flex items-start justify-between gap-4 px-6 pt-5 sm:pt-7">
          <div className="min-w-0">
            <h2 id="summary-title" className="font-display text-[26px] leading-tight font-medium text-ink">
              Summary of your notes
            </h2>
            <p className="mt-1.5 text-[14px] text-muted-ink">Built only from your notes — nothing else.</p>
          </div>
          <button ref={closeRef} type="button" className="btn btn-ghost -mt-1 -mr-2 shrink-0" aria-label="Close summary" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        {/* A fresh body per open / regenerate, so every run starts from clean state. */}
        {open ? (
          <SummaryBody
            key={run.id}
            bookId={bookId}
            noteCount={noteCount}
            fresh={run.fresh}
            onClose={onClose}
            onRestart={(fresh) => setRun((current) => ({ id: current.id + 1, fresh }))}
          />
        ) : null}
      </aside>
    </>
  );
}

function SummaryBody({
  bookId,
  noteCount,
  fresh,
  onClose,
  onRestart,
}: {
  bookId: string;
  noteCount: number;
  fresh: boolean;
  onClose: () => void;
  onRestart: (fresh: boolean) => void;
}) {
  const { seek } = useMedia();
  const toast = useToast();
  const controller = useRef<AbortController | null>(null);
  const [phase, setPhase] = useState<Phase>(noteCount === 0 ? "idle" : "waiting");
  const [status, setStatus] = useState<Status | null>(null);
  const [raw, setRaw] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const [error, setError] = useState<ApiClientError | null>(null);

  useEffect(() => {
    if (noteCount === 0) return;
    const abort = new AbortController();
    controller.current = abort;
    void streamSummary(
      bookId,
      abort.signal,
      (event) => {
        if (event.event === "status") setStatus(event.data);
        if (event.event === "delta") {
          setPhase("streaming");
          setRaw((current) => current + event.data.text);
        }
        if (event.event === "done") {
          setDone(event.data);
          setStatus((current) => (current ? { ...current, remaining: event.data.remaining, limit: event.data.limit } : current));
          setPhase("done");
        }
        if (event.event === "error") {
          setError(new ApiClientError(502, event.data));
          setPhase("error");
        }
      },
      { fresh },
    ).catch((reason: unknown) => {
      if (abort.signal.aborted) return;
      setError(
        reason instanceof ApiClientError
          ? reason
          : new ApiClientError(502, { code: "AI_UPSTREAM_ERROR", message: "The AI service didn't respond. This didn't use one of your summaries." }),
      );
      setPhase("error");
    });
    return () => abort.abort();
    // Started once per mounted body; a note added mid-stream shouldn't restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const streamed = useMemo(() => partialBullets(raw), [raw]);
  const bullets = done?.bullets ?? streamed;
  const live = phase === "waiting" || phase === "streaming";
  const limited = error?.code === "RATE_LIMITED";
  const resetAt = typeof error?.details?.resetAt === "string" ? error.details.resetAt : null;
  const waitingStates = useMemo(
    () => [
      `Reading your ${noteCount} ${noteCount === 1 ? "note" : "notes"}`,
      "Finding what connects them",
      "Matching ideas to your pinned times",
      "Drafting up to five bullets",
    ],
    [noteCount],
  );

  function stop() {
    controller.current?.abort();
    if (raw) setPhase("stopped");
    else onClose();
  }

  async function copy() {
    const text = bullets.map((bullet) => `• ${bullet}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast({ message: "Summary copied" });
    } catch {
      toast({ message: "Couldn't copy — select the text instead" });
    }
  }

  return (
    <>
      <div className="border-b border-hairline px-6 pt-3 pb-5">
        <p className="inline-flex h-6 items-center rounded-full bg-raised px-2.5 font-mono text-[12px] text-muted-ink tabular">
          {status ? `${status.remaining} of ${status.limit} summaries left today` : limited ? "0 summaries left today" : "Up to 10 summaries a day"}
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-auto px-6 py-6" aria-live="polite" aria-busy={live}>
        {noteCount === 0 ? (
          <CenteredState art={<EmptyNotesArt />} title="Nothing to summarise yet" body="Add a note first — the summary is built only from what you write." />
        ) : limited ? (
          <CenteredState
            art={<RestingArt />}
            title={error?.message ?? "Daily limit reached"}
            body={resetAt ? `Resets at ${new Date(resetAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} (midnight UTC).` : "Resets at midnight UTC."}
          />
        ) : phase === "error" && error ? (
          <CenteredState
            art={<ShelfGapArt />}
            title="The summary didn't come through"
            body={error.message}
            action={
              <button type="button" className="btn btn-primary" onClick={() => onRestart(fresh)}>
                Try again
              </button>
            }
          />
        ) : phase === "waiting" ? (
          <div className="flex flex-col items-center pt-6 text-center">
            <SummaryLoaderArt className="text-muted-ink" />
            <div className="mt-6 text-[15px]">
              <ThinkingLine states={waitingStates} />
            </div>
            <div className="mt-10 w-full space-y-5" aria-hidden="true">
              {[92, 78, 85].map((width, index) => (
                <div key={index} className="flex items-center gap-3">
                  <span className="size-1.5 shrink-0 rounded-full bg-track" />
                  <span className="sum-skel" style={{ width: `${width}%`, animationDelay: `${index * 120}ms` }} />
                </div>
              ))}
            </div>
          </div>
        ) : bullets.length > 0 ? (
          <ul className="space-y-5">
            {bullets.map((bullet, index) => {
              const writing = phase === "streaming" && index === bullets.length - 1;
              const question = clubQuestion(bullet);
              if (question !== null) {
                return (
                  <li
                    key={index}
                    className="sum-bullet rounded-note border border-hairline bg-raised px-4 py-3.5 text-[15px] leading-[1.6] text-ink-2"
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-clay uppercase">
                      <ChatIcon />
                      To raise at club
                    </span>
                    <span className="mt-1 block font-display text-[17px] leading-[1.45] text-ink">
                      {renderTimes(question, seek)}
                      {writing ? <InkStar size={13} className="ml-1.5" /> : null}
                    </span>
                  </li>
                );
              }
              return (
                <li key={index} className="sum-bullet flex gap-3.5 text-[16px] leading-[1.6] text-ink-2">
                  <span className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-clay" aria-hidden="true" />
                  <span className="min-w-0">
                    {renderTimes(bullet, seek)}
                    {writing ? <InkStar size={13} className="ml-1.5" /> : null}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}
        {phase === "stopped" ? <p className="mt-6 text-[13px] text-muted-ink">Stopped — this is what was written so far.</p> : null}
      </div>

      {noteCount > 0 && !limited && phase !== "error" ? (
        <footer className="flex min-h-[72px] items-center gap-3 border-t border-hairline px-6 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          {live ? (
            <>
              <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted-ink">
                <InkStar size={14} />
                <span className="truncate">
                  {phase === "waiting" ? "Asking the model…" : `Writing from your ${noteCount} ${noteCount === 1 ? "note" : "notes"}…`}
                </span>
              </span>
              <button type="button" className="btn btn-secondary ml-auto" onClick={stop}>
                <StopIcon />
                Stop
              </button>
            </>
          ) : (
            <>
              <span className="min-w-0 truncate font-mono text-[11px] text-muted-ink" title={done?.model ?? status?.model}>
                {done?.cached ? "Saved summary · notes unchanged" : shortModel(done?.model ?? status?.model)}
              </span>
              <div className="ml-auto flex shrink-0 items-center gap-2">
                <button type="button" className="btn btn-secondary" onClick={() => void copy()} disabled={bullets.length === 0}>
                  Copy
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  title={done?.cached ? "Notes unchanged — this writes a fresh take and uses one summary" : "Write a fresh summary (uses one)"}
                  onClick={() => onRestart(true)}
                >
                  Regenerate
                </button>
              </div>
            </>
          )}
        </footer>
      ) : null}
    </>
  );
}

function CenteredState({ art, title, body, action }: { art: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-2 pt-10 text-center">
      {art}
      <p className="mt-6 font-display text-[22px] leading-snug text-ink">{title}</p>
      <p className="mt-2 max-w-[320px] text-[14px] leading-relaxed text-muted-ink">{body}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

function shortModel(model?: string) {
  if (!model) return "";
  return model.replace(/^[^/]+\//, "").replace(/:free$/, "") + " · free tier";
}

function renderTimes(text: string, seek: (seconds: number) => void) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(CITED_TIME)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index).replace(/\s+$/, " "));
    const times = [...(match[1] ?? "").matchAll(TIME_IN_CITE)].map((time) => Number(time[1]) * 60 + Number(time[2]));
    const range = times.length === 2 && /[-–—]|to/.test(match[1] ?? "");
    times.forEach((seconds, position) => {
      if (position > 0) parts.push(range ? <span key={`${index}-sep-${position}`} className="text-muted-ink" aria-hidden="true">–</span> : " ");
      parts.push(<TimeChip key={`${index}-${position}`} seconds={seconds} seek={seek} />);
    });
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function TimeChip({ seconds, seek }: { seconds: number; seek: (seconds: number) => void }) {
  return (
    <button
      type="button"
      className="mx-0.5 inline-flex h-6 items-center gap-1 rounded-full px-2 align-[1px] font-mono text-[12px] font-medium text-book tabular transition-colors hover:bg-[color-mix(in_srgb,var(--book)_10%,transparent)] dark:text-book-light"
      style={{ background: "color-mix(in srgb, var(--book) 7%, transparent)" }}
      aria-label={`Play from ${formatTimestamp(seconds)}`}
      onClick={() => seek(seconds)}
    >
      <svg width="8" height="9" viewBox="0 0 8 9" aria-hidden="true">
        <path d="M1 1.2v6.6a.5.5 0 0 0 .76.43l5.3-3.3a.5.5 0 0 0 0-.86L1.76.77A.5.5 0 0 0 1 1.2Z" fill="currentColor" />
      </svg>
      {formatTimestamp(seconds)}
    </button>
  );
}

function ChatIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 4.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2H7l-3 2.5v-2.5h0a1.5 1.5 0 0 1-1.5-1.5Z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <rect x="1.5" y="1.5" width="9" height="9" rx="2" fill="currentColor" />
    </svg>
  );
}

import type { BookDetail, PlaybackState } from "@bookclub/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { BookCover } from "@/components/BookCover";
import { ErrorState } from "@/components/ErrorState";
import { MediaProvider } from "@/components/media";
import { NotesPanel } from "@/components/NotesPanel";
import { SummarySheet } from "@/components/SummarySheet";
import { VideoPlayer } from "@/components/VideoPlayer";
import { ApiClientError, getBook, listNotes } from "@/lib/api";

type SeekFn = (seconds: number, options?: { play?: boolean }) => void;

export function BookPage() {
  const { bookId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const sort = params.get("sort") === "time" ? "time" : "newest";
  const book = useQuery({ queryKey: ["book", bookId], queryFn: () => getBook(bookId) });
  const notes = useQuery({
    queryKey: ["notes", bookId, sort],
    queryFn: () => listNotes(bookId, sort === "time" ? "time" : undefined),
  });
  const queryClient = useQueryClient();
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [highlight, setHighlight] = useState<{ id: string; at: number } | null>(null);
  const [blurbOpen, setBlurbOpen] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);
  const seekRef = useRef<SeekFn>(() => {});
  const registerSeek = useCallback((next: SeekFn) => {
    seekRef.current = next;
  }, []);
  const seek = useCallback<SeekFn>((seconds, options) => {
    seekRef.current(seconds, options);
    // On small screens the video can be scrolled away; bring it back so the jump is visible.
    const rect = playerRef.current?.getBoundingClientRect();
    if (rect && (rect.bottom < 0 || rect.top > window.innerHeight)) {
      playerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  /** Keep the book page and the shelf in sync with every save, so the shelf never says "Not started". */
  const onPlayback = useCallback(
    (playback: PlaybackState) => {
      const apply = (current: BookDetail) => (current.id === bookId ? { ...current, playback } : current);
      queryClient.setQueryData(["book", bookId], (current: BookDetail | undefined) => (current ? apply(current) : current));
      queryClient.setQueriesData({ queryKey: ["books"] }, (current: { books: BookDetail[] } | undefined) =>
        current ? { books: current.books.map(apply) } : current,
      );
    },
    [bookId, queryClient],
  );
  const onLeave = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["books"] });
  }, [queryClient]);
  const onFirstPlay = useCallback(() => setHasPlayed(true), []);
  const onTime = useCallback((seconds: number, nextDuration: number) => {
    setTime(seconds);
    if (nextDuration > 0) setDuration(nextDuration);
  }, []);
  const onReady = useCallback(() => setMediaReady(true), []);
  const onMarker = useCallback((id: string) => setHighlight({ id, at: Date.now() }), []);
  const closeSummary = useCallback(() => setSummaryOpen(false), []);

  const pageTitle = book.data?.title ?? (book.isError ? "Book not found" : null);
  useEffect(() => {
    if (pageTitle) document.title = `${pageTitle} · Book Club Notes`;
  }, [pageTitle]);

  const media = useMemo(() => ({ time, duration, hasPlayed, seek }), [time, duration, hasPlayed, seek]);

  if (book.isError) {
    const error = book.error;
    const missing = error instanceof ApiClientError && error.code === "BOOK_NOT_FOUND";
    return (
      <main id="main" tabIndex={-1} className="outline-none">
      <ErrorState
        title={missing ? "This book isn't on our shelf" : "The book didn't load"}
        message={missing ? "We couldn't find a book with this id:" : error instanceof ApiClientError ? error.message : "Something went wrong."}
        id={missing ? bookId : undefined}
        onRetry={missing ? undefined : () => void book.refetch()}
      />
      </main>
    );
  }

  const detail = book.data;
  const noteList = notes.data?.notes ?? [];

  return (
    <MediaProvider value={media}>
      <main
        id="main"
        tabIndex={-1}
        className="book-page outline-none page-enter mx-auto w-full max-w-[1200px] px-4 pb-20 sm:px-6"
        style={detail ? ({ "--book": detail.accent, "--book-light": detail.accentLight } as CSSProperties) : undefined}
      >
        <Link
          to="/"
          className="group -ml-2 inline-flex h-9 items-center gap-1.5 rounded-full px-2 text-[13px] font-medium text-muted-ink no-underline transition-colors hover:bg-raised hover:text-ink"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5">
            <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          The shelf
        </Link>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-12 lg:gap-10">
          {/* On small screens this column dissolves into the grid so the video can stay stuck above the notes. */}
          <div className="max-lg:contents lg:col-span-7">
            {detail ? (
              <header className="flex items-start gap-5">
                <BookCover book={detail} className="!w-[72px] shrink-0 sm:!w-[88px]" />
                <div className="min-w-0 pt-0.5">
                  <p className={`text-[11px] font-semibold tracking-[0.14em] uppercase ${detail.category === "fiction" ? "text-fiction" : "text-nonfiction"}`}>
                    {detail.category === "fiction" ? "Fiction" : "Nonfiction"}
                  </p>
                  <h1 className="mt-1.5 font-display text-[28px] leading-[1.1] font-medium tracking-[-0.015em] text-ink sm:text-[36px]">{detail.title}</h1>
                  <p className="mt-1.5 text-[15px] text-muted-ink">{detail.author}</p>
                </div>
              </header>
            ) : (
              <div className="flex gap-5" aria-hidden="true">
                <div className="bone h-[108px] w-[72px] rounded-[4px] sm:h-[132px] sm:w-[88px]" />
                <div className="flex-1 space-y-3 pt-1">
                  <div className="bone h-3 w-16 rounded" />
                  <div className="bone h-8 w-64 max-w-full rounded" />
                  <div className="bone h-4 w-32 rounded" />
                </div>
              </div>
            )}

            <div ref={playerRef} className="scroll-mt-4 max-lg:sticky max-lg:top-0 max-lg:z-30 max-sm:-mx-4 lg:mt-6">
            <div
              className={`t-skel aspect-video overflow-hidden bg-[#14110e] shadow-paper ring-1 ring-black/5 sm:rounded-card ${detail && mediaReady ? "is-revealed" : ""}`}
            >
              <div className="t-skel-skeleton is-pulsing">
                <div className="h-full w-full bg-[#1f1b16]" />
              </div>
              <div className="t-skel-content h-full">
                {detail ? (
                  <VideoPlayer
                    key={detail.id}
                    bookId={detail.id}
                    title={detail.title}
                    src={detail.videoUrl}
                    notes={noteList}
                    playback={detail.playback}
                    onTime={onTime}
                    onReady={onReady}
                    onPlayback={onPlayback}
                    onFirstPlay={onFirstPlay}
                    onMarker={onMarker}
                    onLeave={onLeave}
                    registerSeek={registerSeek}
                  />
                ) : null}
              </div>
            </div>
            </div>

            {detail ? (
              <div className="lg:mt-6">
                <p className={`max-w-[620px] text-[15px] leading-[1.65] text-ink-2 ${blurbOpen ? "" : "line-clamp-3"}`}>{detail.blurb}</p>
                {detail.blurb.length > 180 ? (
                  <button type="button" className="mt-1 text-[13px] font-medium text-accent-text" onClick={() => setBlurbOpen((open) => !open)}>
                    {blurbOpen ? "Less" : "More"}
                  </button>
                ) : null}
                <p className="mt-4 hidden text-[12px] text-muted-ink sm:block">
                  <kbd className="kbd">Space</kbd> play · <kbd className="kbd">←</kbd>
                  <kbd className="kbd">→</kbd> 5s · <kbd className="kbd">N</kbd> new note · <kbd className="kbd">P</kbd> pin · <kbd className="kbd">F</kbd> full screen
                </p>
              </div>
            ) : null}
          </div>

          <div className="lg:sticky lg:top-6 lg:col-span-5">
            {notes.isError ? (
              <div className="rounded-card border border-hairline bg-surface p-6 text-center shadow-paper">
                <p className="font-display text-[20px] text-ink">Couldn't load your notes</p>
                <p className="mt-1.5 text-[14px] text-muted-ink">{notes.error instanceof ApiClientError ? notes.error.message : "Check your connection."}</p>
                <button type="button" className="btn btn-secondary mt-4" onClick={() => void notes.refetch()}>
                  Try again
                </button>
              </div>
            ) : notes.isPending || !detail ? (
              <div className="rounded-card border border-hairline bg-surface p-5 shadow-paper" aria-hidden="true">
                <div className="bone h-6 w-24 rounded" />
                <div className="bone mt-5 h-[120px] rounded-field" />
                {[0, 1, 2].map((index) => (
                  <div key={index} className="bone mt-3 h-[84px] rounded-note" />
                ))}
              </div>
            ) : (
              <NotesPanel
                bookId={detail.id}
                notes={noteList}
                sort={sort}
                highlight={highlight}
                onSort={(next) => {
                  const paramsNext = new URLSearchParams(params);
                  if (next === "time") paramsNext.set("sort", "time");
                  else paramsNext.delete("sort");
                  setParams(paramsNext, { replace: true });
                }}
                onSummarise={() => setSummaryOpen(true)}
              />
            )}
          </div>
        </div>
        {detail ? (
          <SummarySheet bookId={detail.id} noteCount={notes.data?.notes.length ?? detail.noteCount} open={summaryOpen} onClose={closeSummary} />
        ) : null}
      </main>
    </MediaProvider>
  );
}

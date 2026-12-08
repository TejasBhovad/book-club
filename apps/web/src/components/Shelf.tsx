import { formatTimestamp, type BookDetail } from "@bookclub/shared";
import type { CSSProperties } from "react";
import { Link } from "react-router";
import { BookCover } from "./BookCover";

export function Shelf({ books }: { books: BookDetail[] }) {
  return (
    <ul className="shelf-enter mt-10 grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] sm:gap-x-8 sm:gap-y-14">
      {books.map((book) => {
        const state = progressOf(book);
        return (
          <li
            key={book.id}
            className="border-b border-hairline py-5 sm:border-0 sm:py-0"
            style={{ "--spine": book.accent, "--spine-light": book.accentLight } as CSSProperties}
          >
            <Link to={`/books/${book.id}`} className="cover-link flex gap-4 no-underline sm:block">
              <div className="relative w-[92px] shrink-0 pb-2.5 sm:w-auto">
                <BookCover book={book} className="h-[138px] w-[92px] sm:h-auto sm:w-[calc(100%-12px)] sm:mx-auto" />
                <div className="shelf-plank absolute inset-x-[-8px] bottom-0 hidden sm:block" />
              </div>
              <div className="min-w-0 flex-1 pt-1 sm:pt-4">
                <p className={`text-[11px] font-medium tracking-[0.14em] uppercase ${book.category === "fiction" ? "text-fiction" : "text-nonfiction"}`}>
                  {book.category === "fiction" ? "Fiction" : "Nonfiction"}
                </p>
                <h2 className="mt-1 font-display text-[20px] leading-tight font-medium text-ink sm:text-[19px]">{book.title}</h2>
                <p className="mt-1 text-[13px] text-muted-ink">{book.author}</p>
                <div className="mt-3 flex items-center gap-3">
                  <span
                    className="h-1 flex-1 overflow-hidden rounded-full bg-track"
                    role="progressbar"
                    aria-label="Intro watched"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(state.percent)}
                  >
                    <span className="shelf-progress block h-full rounded-full" style={{ width: `${state.percent}%` }} />
                  </span>
                  <span className={`inline-flex items-center gap-1 font-mono text-[12px] tabular ${state.kind === "done" ? "text-ink-2" : "text-muted-ink"}`}>
                    {state.kind === "done" ? (
                      <>
                        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                          <path className="shelf-check" d="M2.5 6.2 5 8.6l4.5-5" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Watched
                      </>
                    ) : state.kind === "started" ? (
                      `Resume ${formatTimestamp(state.position)}`
                    ) : (
                      "Not started"
                    )}
                  </span>
                </div>
                <p className={`mt-2.5 inline-flex items-center gap-1.5 text-[13px] ${book.noteCount === 0 ? "text-muted-ink" : "text-ink-2"}`}>
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="opacity-70">
                    <path d="M3.5 2.5h9a1 1 0 0 1 1 1v6.8L10.3 13.5H3.5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                    <path d="M5.5 6h5M5.5 8.5h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                  </svg>
                  {book.noteCount === 0 ? "No notes yet" : `${book.noteCount} ${book.noteCount === 1 ? "note" : "notes"}`}
                </p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function progressOf(book: BookDetail) {
  const playback = book.playback;
  if (!playback) return { kind: "new" as const, percent: 0, position: 0 };
  const duration = playback.durationSec ?? 0;
  const furthest = Math.max(playback.furthestSec, playback.positionSec);
  if (playback.completed) return { kind: "done" as const, percent: 100, position: playback.positionSec };
  if (furthest <= 0.25) return { kind: "new" as const, percent: 0, position: 0 };
  const percent = duration > 0 ? Math.min(100, Math.max(4, (furthest / duration) * 100)) : 8;
  return { kind: "started" as const, percent, position: playback.positionSec };
}

export function ShelfSkeleton() {
  return (
    <div className="mt-10 grid grid-cols-1 gap-0 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] sm:gap-x-8 sm:gap-y-14" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex gap-4 py-5 sm:block sm:py-0">
          <div className="bone h-[138px] w-[92px] sm:aspect-[2/3] sm:h-auto sm:w-full" />
          <div className="flex-1 space-y-2 pt-2 sm:pt-4">
            <div className="bone h-3 w-16" />
            <div className="bone h-5 w-32" />
            <div className="bone h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

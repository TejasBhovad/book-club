import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { ErrorState } from "@/components/ErrorState";
import { FilterTabs } from "@/components/FilterTabs";
import { Shelf, ShelfSkeleton } from "@/components/Shelf";
import { PageTurnIcon } from "@/components/Art";
import { ThinkingLine } from "@/components/ThinkingLine";
import { ApiClientError, isOfflineError, listBooks } from "@/lib/api";

const WAKING = ["Waking the server", "The free host naps when idle", "This can take up to a minute"] as const;

export function LibraryPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get("category");
  const known = requested === "fiction" || requested === "nonfiction";
  const invalid = requested != null && !known;
  const active = known ? requested : "all";
  const query = useQuery({
    queryKey: ["books", invalid ? requested : "all"],
    queryFn: () => listBooks(invalid ? requested : undefined),
    retry: (count, error) => isOfflineError(error) && count < 8,
    retryDelay: (attempt) => Math.min(1500 * (attempt + 1), 8000),
  });
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    document.title = "Book Club Notes · Your shelf";
  }, []);

  useEffect(() => {
    if (!query.isPending) return;
    const timer = window.setTimeout(() => setSlow(true), 700);
    return () => window.clearTimeout(timer);
  }, [query.isPending]);
  const waking = slow && query.isPending;

  const books = query.data?.books ?? [];
  const fiction = books.filter((book) => book.category === "fiction").length;
  const nonfiction = books.filter((book) => book.category === "nonfiction").length;
  const inProgress = books.filter((book) => book.playback && !book.playback.completed && book.playback.furthestSec > 0.25).length;
  const watched = books.filter((book) => book.playback?.completed).length;
  const noteTotal = books.reduce((sum, book) => sum + book.noteCount, 0);
  const visible = active === "all" ? books : books.filter((book) => book.category === active);

  return (
    <main id="main" tabIndex={-1} className="page-enter outline-none mx-auto w-full max-w-[1200px] px-4 pb-16 sm:px-6">
      <h1 className="font-display text-[40px] leading-none font-light tracking-[-0.025em] text-ink sm:text-[56px]">The shelf</h1>
      <div className="mt-3 max-w-[600px] text-[17px] leading-[1.55] text-muted-ink">
        {waking || (query.isError && isOfflineError(query.error)) ? (
          <span className="inline-flex items-center gap-2">
            <PageTurnIcon className="text-accent-text" />
            <ThinkingLine states={WAKING} />
          </span>
        ) : (
          <p>Five books. Your notes stay pinned to the minute you heard them.</p>
        )}
      </div>
      {query.isError && query.error instanceof ApiClientError ? (
        <ErrorState title="The shelf didn't load" message={query.error.message} onRetry={() => void query.refetch()} />
      ) : query.isPending ? (
        <ShelfSkeleton />
      ) : (
        <>
          <FilterTabs
            value={active}
            summary={`${watched} watched · ${inProgress} in progress · ${noteTotal} ${noteTotal === 1 ? "note" : "notes"}`}
            onChange={(id) => {
              const next = new URLSearchParams(params);
              if (id === "all") next.delete("category");
              else next.set("category", id);
              setParams(next);
            }}
            options={[
              { id: "all", label: "All", count: books.length },
              { id: "fiction", label: "Fiction", count: fiction },
              { id: "nonfiction", label: "Nonfiction", count: nonfiction },
            ]}
          />
          {visible.length === 0 ? (
            <p className="mt-10 text-muted-ink">Nothing on this shelf.</p>
          ) : (
            <Shelf books={visible} />
          )}
        </>
      )}
    </main>
  );
}
